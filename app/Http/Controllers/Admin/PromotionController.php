<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Activity;
use App\Models\Promotion;
use App\Models\Service;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PromotionController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('admin/promotions/index', [
            'promotions' => Promotion::with('services:id,name')->orderByDesc('ends_on')->get()->map(fn ($p) => [
                ...$p->only('id', 'title', 'description', 'discount_percent', 'is_active', 'applies_to_all', 'note'),
                'starts_on' => $p->starts_on->toDateString(),
                'ends_on' => $p->ends_on->toDateString(),
                'state' => $p->state(),
                'service_ids' => $p->services->pluck('id'),
                'service_names' => $p->services->pluck('name'),
            ]),
            'services' => Service::orderBy('name')->get(['id', 'name', 'price', 'is_active']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $this->validated($request);
        $promotion = Promotion::create($data);
        $promotion->services()->sync($data['applies_to_all'] ? [] : $request->input('service_ids', []));
        Activity::record('promotion.created', "Promotion \"{$promotion->title}\" created");

        return back()->with('success', 'Promotion saved.');
    }

    public function update(Request $request, Promotion $promotion): RedirectResponse
    {
        $data = $this->validated($request);
        $promotion->update($data);
        $promotion->services()->sync($data['applies_to_all'] ? [] : $request->input('service_ids', []));

        return back()->with('success', 'Promotion updated.');
    }

    public function destroy(Promotion $promotion): RedirectResponse
    {
        $promotion->delete();

        return back()->with('success', 'Promotion deleted.');
    }

    private function validated(Request $request): array
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:80'],
            'description' => ['nullable', 'string', 'max:400'],
            'discount_percent' => ['required', 'integer', 'min:1', 'max:90'],
            'starts_on' => ['required', 'date'],
            'ends_on' => ['required', 'date', 'after_or_equal:starts_on'],
            'is_active' => ['boolean'],
            'applies_to_all' => ['boolean'],
            'service_ids' => ['array', 'required_if:applies_to_all,false'],
            'service_ids.*' => ['integer', 'exists:services,id'],
            'note' => ['nullable', 'string', 'max:200'],
        ], ['service_ids.required_if' => 'Choose at least one service, or apply the offer to all services.']);

        unset($data['service_ids']);

        return $data;
    }
}
