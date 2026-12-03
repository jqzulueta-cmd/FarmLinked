<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class MessageController extends Controller
{
    public function index(Request $request)
    {
        $me = $request->user()->id;

        // one row per conversation (newest first), counted in the database instead of loading every message
        $threads = DB::table('messages')->where(fn ($q) => $q->where('sender_id', $me)->orWhere('recipient_id', $me))
            ->selectRaw('CASE WHEN sender_id = ? THEN recipient_id ELSE sender_id END AS other', [$me])
            ->selectRaw('MAX(id) AS last_id')
            ->selectRaw('SUM(CASE WHEN recipient_id = ? AND read_at IS NULL THEN 1 ELSE 0 END) AS unread', [$me])
            ->groupBy('other')->orderByDesc('last_id')->get()->keyBy('other');

        // ?with=ID opens (or starts) a conversation, e.g. from "Message farmer"; unknown or unrelated ids are ignored (no name lookup)
        $with = (int) $request->query('with');
        if ($with && $with !== $me && ! $threads->has($with) && ! self::mayStart($request->user(), $with)) {
            $with = 0;
        }
        $active = $with ?: (int) $threads->keys()->first();

        // the open conversation: its newest messages, "Load earlier" raises ?earlier
        $earlier = min(2000, max(50, (int) $request->query('earlier', 50)));
        $between = fn ($q) => $q->where(fn ($w) => $w->where('sender_id', $me)->where('recipient_id', $active))
            ->orWhere(fn ($w) => $w->where('sender_id', $active)->where('recipient_id', $me));
        $messages = $active ? DB::table('messages')->where($between)->orderByDesc('id')->limit($earlier + 1)->get() : collect();
        $more = $messages->count() > $earlier;

        if ($active) {
            DB::table('messages')->where('sender_id', $active)->where('recipient_id', $me)->whereNull('read_at')->update(['read_at' => now()]);
        }

        $ids = ($threads->has($active) ? $threads->keys() : $threads->keys()->prepend($active))->filter(); // a new chat goes on top
        $names = User::whereIn('id', $ids)->pluck('name', 'id');

        return Inertia::render('messages', [
            'active' => $active ?: null,
            'earlier' => $more ? $earlier : null, // null: the whole conversation is shown
            'threads' => $ids->map(fn ($id) => [
                'id' => (int) $id,
                'name' => $names[$id] ?? 'User',
                'unread' => $id == $active ? 0 : (int) ($threads[$id]->unread ?? 0),
                'messages' => $id == $active
                    ? $messages->take($earlier)->reverse()->map(fn ($m) => ['id' => $m->id, 'from' => $m->sender_id == $me ? 'me' : 'them', 'text' => $m->body, 'photo' => $m->photo_path ? "/messages/{$m->id}/photo" : null])->values()
                    : [],
            ])->values(),
        ]);
    }

    /** Who you may message first: any farmer (their shop is public), anyone you share an order with, or anyone if you are an admin. */
    private static function mayStart(User $me, int $id): bool
    {
        $other = User::find($id);
        if (! $other) {
            return false;
        }
        if ($me->role === 'admin' || $other->role === 'farmer') {
            return true;
        }

        // buyer <-> seller of the same order, either way round (covers revoked sellers and the buyers who wrote to them)
        return \App\Models\Payout::where(fn ($q) => $q->where('seller_id', $me->id)->whereHas('order', fn ($o) => $o->where('user_id', $id)))
            ->orWhere(fn ($q) => $q->where('seller_id', $id)->whereHas('order', fn ($o) => $o->where('user_id', $me->id)))
            ->exists();
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'to' => ['required', 'integer', 'exists:users,id', 'not_in:' . $request->user()->id],
            'body' => ['required_without:photo', 'nullable', 'string', 'max:2000'],
            'photo' => ['nullable', 'image', 'max:4096'], // one photo per message, e.g. "is this the right sack?"
        ]);
        $me = $request->user()->id;
        $replying = DB::table('messages')->where(fn ($q) => $q->where(['sender_id' => $data['to'], 'recipient_id' => $me])
            ->orWhere(fn ($w) => $w->where(['sender_id' => $me, 'recipient_id' => $data['to']])))->exists();
        abort_unless($replying || self::mayStart($request->user(), (int) $data['to']), 403);

        DB::table('messages')->insert([
            'sender_id' => $request->user()->id, 'recipient_id' => $data['to'], 'body' => $data['body'] ?? '',
            'photo_path' => \App\Support\Uploads::store($request->file('photo'), 'message-photos', 'local'),
            'created_at' => now(), 'updated_at' => now(),
        ]);

        return back();
    }
}
