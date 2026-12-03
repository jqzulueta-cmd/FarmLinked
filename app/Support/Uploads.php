<?php

namespace App\Support;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

/**
 * Uploaded files, also kept in the database: the host's disk is wiped on every deploy and restart,
 * so docker/start.sh runs `php artisan uploads:restore` to write them back.
 * shortcut: files live in the DB (4 MB upload cap, TiDB rows max 6 MB); move to object storage (S3/R2) if uploads grow large or many.
 */
class Uploads
{
    public static function store(?UploadedFile $file, string $dir, string $disk): ?string
    {
        if (! $file) {
            return null;
        }
        $path = $file->store($dir, $disk);
        abort_unless($path, 500, 'Could not save the upload.');

        try {
            DB::table('uploads')->insert([
                'disk' => $disk, 'path' => $path, 'contents' => Storage::disk($disk)->get($path),
                'created_at' => now(), 'updated_at' => now(),
            ]);
        } catch (\Throwable $e) {
            Storage::disk($disk)->delete($path); // not in the database = gone after the next deploy, so fail now instead
            throw $e;
        }

        return $path;
    }

    public static function delete(string $disk, string $path): void
    {
        Storage::disk($disk)->delete($path);
        DB::table('uploads')->where(['disk' => $disk, 'path' => $path])->delete();
    }

    /** Writes back every stored upload missing from disk; returns how many. */
    public static function restore(): int
    {
        $restored = 0;
        // 20 rows per query: each holds a photo of up to 4 MB, and the free instance has 512 MB
        foreach (DB::table('uploads')->lazyById(20) as $row) {
            if (! Storage::disk($row->disk)->exists($row->path)) {
                Storage::disk($row->disk)->put($row->path, $row->contents);
                $restored++;
            }
        }

        return $restored;
    }
}
