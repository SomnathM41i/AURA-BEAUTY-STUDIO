<?php

namespace App\Http\Controllers;

use App\Models\GalleryImage;
use App\Models\Promotion;
use App\Models\ServiceCategory;
use App\Services\SalonSettings;
use Inertia\Inertia;
use Inertia\Response;

class PublicSiteController extends Controller
{
    public function __construct(private SalonSettings $settings) {}

    public function home(): Response
    {
        $catalog = $this->catalog();

        return Inertia::render('public/home', [
            'featured' => collect($catalog)->flatMap(fn ($c) => $c['services'])->where('is_featured', true)->values()->take(6),
            'categories' => collect($catalog)->map(fn ($c) => ['name' => $c['name'], 'slug' => $c['slug'], 'description' => $c['description'], 'count' => count($c['services'])])->values(),
            'menu' => $catalog,
            'gallery' => $this->galleryImages()->take(9)->values(),
            'promotions' => $this->livePromotions(),
            'testimonials' => $this->testimonials(),
        ]);
    }

    public function about(): Response
    {
        return Inertia::render('public/about', [
            'gallery' => $this->galleryImages()->take(4)->values(),
        ]);
    }

    public function services(): Response
    {
        return Inertia::render('public/services', [
            'catalog' => $this->catalog(),
            'promotions' => $this->livePromotions(),
        ]);
    }

    public function gallery(): Response
    {
        return Inertia::render('public/gallery', ['images' => $this->galleryImages()]);
    }

    public function contact(): Response
    {
        return Inertia::render('public/contact');
    }

    private function galleryImages(): \Illuminate\Support\Collection
    {
        return GalleryImage::where('is_published', true)->orderBy('sort_order')->get()
            ->map(fn ($g) => ['id' => $g->id, 'title' => $g->title, 'category' => $g->category, 'src' => $g->image_path, 'source_url' => $g->source_url]);
    }

    private function livePromotions(): array
    {
        return Promotion::live()->with('services:id,name')->orderByDesc('discount_percent')->get()
            ->map(fn ($p) => [
                'id' => $p->id,
                'title' => $p->title,
                'description' => $p->description,
                'discount_percent' => $p->discount_percent,
                'ends_on' => $p->ends_on->toDateString(),
                'applies_to_all' => $p->applies_to_all,
                'services' => $p->services->pluck('name'),
            ])->all();
    }

    /** Verified testimonials with permission only. */
    private function testimonials(): array
    {
        return collect((array) $this->settings->get('testimonials', []))
            ->filter(fn ($t) => ! empty($t['permission']) && ! empty($t['text']))
            ->values()->all();
    }

    public function catalog(): array
    {
        $promotions = Promotion::live()->with('services:id')->get();

        return ServiceCategory::with(['services' => fn ($q) => $q->active()->with('category')])
            ->orderBy('sort_order')->get()
            ->map(fn ($c) => [
                'id' => $c->id,
                'name' => $c->name,
                'slug' => $c->slug,
                'description' => $c->description,
                'services' => $c->services->map(fn ($s) => $s->toPublicArray($promotions))->values(),
            ])
            ->filter(fn ($c) => count($c['services']) > 0)
            ->values()->all();
    }
}
