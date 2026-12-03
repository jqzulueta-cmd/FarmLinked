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
        $all = DB::table('messages')->where('sender_id', $me)->orWhere('recipient_id', $me)->orderBy('id')->get();

        // one thread per other person
        $threads = $all->groupBy(fn ($m) => $m->sender_id == $me ? $m->recipient_id : $m->sender_id);

        // ?with=ID opens (or starts) a conversation, e.g. from "Message farmer"; unknown or unrelated ids are ignored (no name lookup)
        $with = (int) $request->query('with');
        if ($with && $with !== $me && ! $threads->has($with)) {
            if (self::mayStart($request->user(), $with)) {
                $threads[$with] = collect();
            } else {
                $with = 0;
            }
        }

        $names = User::whereIn('id', $threads->keys())->pluck('name', 'id');
        $active = $with ?: $threads->keys()->sortByDesc(fn ($id) => $threads[$id]->last()?->id)->first();

        if ($active && $threads->has($active)) {
            DB::table('messages')->where('sender_id', $active)->where('recipient_id', $me)->whereNull('read_at')->update(['read_at' => now()]);
        }

        return Inertia::render('messages', [
            'active' => $active ? (int) $active : null,
            'threads' => $threads->map(fn ($msgs, $id) => [
                'id' => (int) $id,
                'name' => $names[$id] ?? 'User',
                'unread' => $id == $active ? 0 : $msgs->where('recipient_id', $me)->whereNull('read_at')->count(),
                'messages' => $msgs->map(fn ($m) => ['id' => $m->id, 'from' => $m->sender_id == $me ? 'me' : 'them', 'text' => $m->body])->values(),
            ])->sortByDesc(fn ($t) => $t['messages']->last()['id'] ?? PHP_INT_MAX)->values(),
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
            'body' => ['required', 'string', 'max:2000'],
        ]);
        $me = $request->user()->id;
        $replying = DB::table('messages')->where(fn ($q) => $q->where(['sender_id' => $data['to'], 'recipient_id' => $me])
            ->orWhere(fn ($w) => $w->where(['sender_id' => $me, 'recipient_id' => $data['to']])))->exists();
        abort_unless($replying || self::mayStart($request->user(), (int) $data['to']), 403);

        DB::table('messages')->insert([
            'sender_id' => $request->user()->id, 'recipient_id' => $data['to'], 'body' => $data['body'],
            'created_at' => now(), 'updated_at' => now(),
        ]);

        return back();
    }
}
