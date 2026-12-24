<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Service;
use App\Models\ServiceCategory;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ServiceController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('admin/services/index', [
            'categories' => ServiceCategory::withCount('services')->orderBy('sort_order')->get(),
            'services' => Service::with('category:id,name')->withCount('appointments')
                ->orderBy('service_category_id')->orderBy('sort_order')->get(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $this->validated($request);
        $data['slug'] = $this->uniqueSlug($data['name']);
        Service::create($data);

        return back()->with('success', 'Service added.');
    }

    public function update(Request $request, Service $service): RedirectResponse
    {
        $data = $this->validated($request, $service);
        if ($data['name'] !== $service->name) {
            $data['slug'] = $this->uniqueSlug($data['name'], $service->id);
        }
        $service->update($data);

        return back()->with('success', 'Service updated.');
    }

    public function toggle(Request $request, Service $service): RedirectResponse
    {
        $field = $request->validate(['field' => ['required', Rule::in(['is_active', 'is_bookable', 'is_featured'])]])['field'];
        $service->update([$field => ! $service->{$field}]);

        return back()->with('success', 'Service updated.');
    }

    public function destroy(Service $service): RedirectResponse
    {
        // Past appointments keep their service name snapshot.
        $this->deleteUpload($service->image_path);
        $service->delete();

        return back()->with('success', 'Service removed.');
    }

    private function validated(Request $request, ?Service $service = null): array
    {
        $data = $request->validate([
            'service_category_id' => ['required', Rule::exists('service_categories', 'id')],
            'name' => ['required', 'string', 'max:100'],
            'description' => ['nullable', 'string', 'max:1000'],
            'duration_minutes' => ['required', 'integer', 'min:5', 'max:600'],
            'price' => ['nullable', 'integer', 'min:0', 'max:1000000'],
            'price_suffix' => ['nullable', 'string', 'max:30'],
            'content_status' => ['required', Rule::in([Service::STATUS_VERIFIED, Service::STATUS_SAMPLE])],
            'is_active' => ['boolean'],
            'is_bookable' => ['boolean'],
            'is_featured' => ['boolean'],
            'sort_order' => ['nullable', 'integer', 'min:0', 'max:999'],
            'image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:4096'],
            'remove_image' => ['boolean'],
        ]);

        if ($request->hasFile('image')) {
            $this->deleteUpload($service?->image_path);
            $data['image_path'] = Storage::disk('uploads')->url($request->file('image')->store('services', 'uploads'));
        } elseif ($request->boolean('remove_image')) {
            $this->deleteUpload($service?->image_path);
            $data['image_path'] = null;
        }

        unset($data['image'], $data['remove_image']);
        $data['sort_order'] ??= 0;

        return $data;
    }

    private function deleteUpload(?string $url): void
    {
        if ($url && str_starts_with($url, '/uploads/')) {
            Storage::disk('uploads')->delete(substr($url, strlen('/uploads/')));
        }
    }

    private function uniqueSlug(string $name, ?int $ignore = null): string
    {
        $base = Str::slug($name);
        $slug = $base;
        $i = 2;
        while (Service::where('slug', $slug)->when($ignore, fn ($q) => $q->whereKeyNot($ignore))->exists()) {
            $slug = "{$base}-{$i}";
            $i++;
        }

        return $slug;
    }
}
