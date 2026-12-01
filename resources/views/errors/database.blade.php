<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{{ ($offline ?? true) ? 'Cannot connect to the database' : 'Database error' }} - FarmLinked</title>
    {{-- Self-contained on purpose: this page must work when the database and the built assets are unavailable --}}
    <style>
        body { margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 16px; box-sizing: border-box; background: #F3FCF4; color: #151D19; font-family: 'Plus Jakarta Sans', system-ui, sans-serif; }
        main { max-width: 420px; width: 100%; box-sizing: border-box; background: #fff; border: 1px solid #E2E8DF; border-radius: 16px; padding: 32px; text-align: center; }
        .brand { font-weight: 800; color: #0D3B2E; font-size: 20px; }
        .brand span { color: #2F8F4E; }
        h1 { color: #0D3B2E; font-size: 22px; margin: 20px 0 8px; }
        p { color: #5A6B62; font-size: 14px; line-height: 1.6; margin: 0 0 20px; }
        button { border: 0; border-radius: 999px; background: #0D3B2E; color: #D4F34A; font-family: inherit; font-size: 14px; font-weight: 700; padding: 12px 28px; cursor: pointer; }
    </style>
</head>
<body>
    <main role="alert">
        <div class="brand">Farm<span>Linked</span></div>
        @if ($offline ?? true)
            <h1>We can't connect to the database</h1>
            <p>Your request was not completed. Please wait a moment and try again. If this keeps happening, contact the administrator.</p>
        @else
            <h1>We couldn't load or save your data</h1>
            <p>The database reported an error. Try again, then check that your change was saved. If this keeps happening, contact the administrator.</p>
        @endif
        <button type="button" onclick="window.top.location.reload()">Try again</button>
    </main>
</body>
</html>
