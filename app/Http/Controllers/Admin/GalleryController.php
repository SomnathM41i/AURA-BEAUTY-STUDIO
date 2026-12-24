<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\GalleryImage;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class GalleryController extends Controller
{
    public const CATEGORIES = ['Salon Interior', 'Hair', 'Hair Treatments', 'Skin', 'Nails', 'Makeup', 'Brand'];

    public function index(): Response
    {
        return Inertia::render('admin/gallery/index', [
            'images' => GalleryImage::orderBy('sort_order')->get(),
            'categories' => self::CATEGORIES,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:100'],
            'category' => ['required', 'in:'.implode(',', self::CATEGORIES)],
            'image' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:6144'],
            'source_note' => ['nullable', 'string', 'max:200'],
        ]);

        GalleryImage::create([
            'title' => $data['title'],
            'category' => $data['category'],
            'source_note' => $data['source_note'] ?? 'Uploaded by salon',
            'image_path' => Storage::disk('uploads')->url($request->file('image')->store('gallery', 'uploads')),
            'sort_order' => (int) GalleryImage::max('sort_order') + 1,
        ]);

        return back()->with('success', 'Photo added to the gallery.');
    }

    public function update(Request $request, GalleryImage $image): RedirectResponse
    {
        $data = $request->validate([
            'title' => ['sometimes', 'string', 'max:100'],
            'category' => ['sometimes', 'in:'.implode(',', self::CATEGORIES)],
            'is_published' => ['sometimes', 'boolean'],
            'sort_order' => ['sometimes', 'integer', 'min:0', 'max:999'],
        ]);
        $image->update($data);

        return back()->with('success', 'Gallery updated.');
    }

    public function destroy(GalleryImage $image): RedirectResponse
    {
        if (str_starts_with($image->image_path, '/uploads/')) {
            Storage::disk('uploads')->delete(substr($image->image_path, strlen('/uploads/')));
        }
        $image->delete();

        return back()->with('success', 'Photo removed.');
    }
}
