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

        // ?with=ID opens (or starts) a conversation, e.g. from "Message farmer"
        $with = (int) $request->query('with');
        if ($with && $with !== $me && ! $threads->has($with) && User::whereKey($with)->exists()) {
            $threads[$with] = collect();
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

    public function store(Request $request)
    {
        $data = $request->validate([
            'to' => ['required', 'integer', 'exists:users,id', 'not_in:' . $request->user()->id],
            'body' => ['required', 'string', 'max:2000'],
        ]);

        DB::table('messages')->insert([
            'sender_id' => $request->user()->id, 'recipient_id' => $data['to'], 'body' => $data['body'],
            'created_at' => now(), 'updated_at' => now(),
        ]);

        return back();
    }
}
