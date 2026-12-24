<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Collection;

class Service extends Model
{
    public const STATUS_VERIFIED = 'verified';
    public const STATUS_SAMPLE = 'sample';

    protected $fillable = [
        'service_category_id', 'name', 'slug', 'description', 'image_path', 'duration_minutes',
        'price', 'price_suffix', 'content_status', 'source_note', 'is_active', 'is_bookable',
        'is_featured', 'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
            'is_bookable' => 'boolean',
            'is_featured' => 'boolean',
            'price' => 'integer',
            'duration_minutes' => 'integer',
        ];
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(ServiceCategory::class, 'service_category_id');
    }

    public function promotions(): BelongsToMany
    {
        return $this->belongsToMany(Promotion::class);
    }

    public function appointments(): HasMany
    {
        return $this->hasMany(Appointment::class);
    }

    public function scopeActive(Builder $query): void
    {
        $query->where('is_active', true);
    }

    /** The best currently-live promotion for this service, from a preloaded list. */
    public function bestPromotion(Collection $livePromotions): ?Promotion
    {
        return $livePromotions
            ->filter(fn (Promotion $p) => $p->applies_to_all || $p->services->contains('id', $this->id))
            ->sortByDesc('discount_percent')
            ->first();
    }

    /** Public representation used by the website and booking wizard. */
    public function toPublicArray(Collection $livePromotions): array
    {
        $promo = $this->bestPromotion($livePromotions);

        return [
            'id' => $this->id,
            'name' => $this->name,
            'slug' => $this->slug,
            'description' => $this->description,
            'image' => $this->image_path,
            'duration_minutes' => $this->duration_minutes,
            'price' => $this->price,
            'price_suffix' => $this->price_suffix,
            'promo_price' => ($promo && $this->price) ? (int) round($this->price * (100 - $promo->discount_percent) / 100) : null,
            'promotion' => $promo ? ['title' => $promo->title, 'discount_percent' => $promo->discount_percent, 'ends_on' => $promo->ends_on->toDateString()] : null,
            'is_sample' => $this->content_status !== self::STATUS_VERIFIED,
            'is_bookable' => $this->is_bookable,
            'is_featured' => $this->is_featured,
            'category' => $this->category?->name,
            'category_slug' => $this->category?->slug,
        ];
    }
}
