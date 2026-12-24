<!DOCTYPE html>
<html lang="en-IN">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
        <meta name="theme-color" content="#fbf7f0">
        <meta name="description" content="AURA BEAUTY STUDIO, Koregaon Park, Pune. Hair, skin, nails and makeup. Book your appointment online or on WhatsApp.">
        <meta property="og:title" content="AURA BEAUTY STUDIO · Koregaon Park, Pune">
        <meta property="og:description" content="Your Beauty, Our Passion. Hair | Skin | Nails in Koregaon Park, Pune.">
        <meta property="og:image" content="{{ url('/images/ig/logo-profile.jpg') }}">
        <link rel="icon" href="/images/ig/logo-profile.jpg" type="image/jpeg">
        <link rel="apple-touch-icon" href="/images/ig/logo-profile.jpg">

        <title inertia>{{ config('app.name', 'AURA BEAUTY STUDIO') }}</title>

        @routes
        @viteReactRefresh
        @vite(['resources/js/app.tsx', "resources/js/pages/{$page['component']}.tsx"])
        @inertiaHead
    </head>
    <body class="font-sans antialiased">
        @inertia
    </body>
</html>
