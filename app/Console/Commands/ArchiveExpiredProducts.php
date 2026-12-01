<?php

namespace App\Console\Commands;

use App\Models\Product;
use Carbon\Carbon;
use Illuminate\Console\Command;

class ArchiveExpiredProducts extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'products:archive-expired';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Archive products that have passed their best_before date';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $expired = Product::whereNotNull('best_before')
            ->where('best_before', '<', Carbon::today())
            ->where('status', 'active')
            ->get();

        $count = $expired->count();

        if ($count > 0) {
            Product::whereNotNull('best_before')
                ->where('best_before', '<', Carbon::today())
                ->where('status', 'active')
                ->update(['status' => 'hidden']);
        }

        $this->info("Archived {$count} expired product(s).");

        return self::SUCCESS;
    }
}
