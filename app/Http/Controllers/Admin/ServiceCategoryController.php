<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ServiceCategory;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class ServiceCategoryController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:60', Rule::unique('service_categories', 'name')],
            'description' => ['nullable', 'string', 'max:300'],
            'sort_order' => ['nullable', 'integer', 'min:0', 'max:999'],
        ]);
        ServiceCategory::create([...$data, 'slug' => Str::slug($data['name']), 'sort_order' => $data['sort_order'] ?? 0]);

        return back()->with('success', 'Category added.');
    }

    public function update(Request $request, ServiceCategory $category): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:60', Rule::unique('service_categories', 'name')->ignore($category->id)],
            'description' => ['nullable', 'string', 'max:300'],
            'sort_order' => ['nullable', 'integer', 'min:0', 'max:999'],
        ]);
        $category->update([...$data, 'slug' => Str::slug($data['name']), 'sort_order' => $data['sort_order'] ?? 0]);

        return back()->with('success', 'Category updated.');
    }

    public function destroy(ServiceCategory $category): RedirectResponse
    {
        if ($category->services()->exists()) {
            return back()->with('error', 'Move or remove the services in this category first.');
        }
        $category->delete();

        return back()->with('success', 'Category removed.');
    }
}
