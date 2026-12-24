<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('customers', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('phone', 20)->unique(); // E.164 digits without "+", e.g. 919800000000
            $table->string('email')->nullable();
            $table->text('notes')->nullable();
            // Consent to receive booking updates (acknowledgement, confirmation, reminders) on WhatsApp
            $table->boolean('whatsapp_updates_consent')->default(false);
            // Separate opt-in for offers and promotions
            $table->boolean('marketing_consent')->default(false);
            $table->timestamp('marketing_consent_at')->nullable();
            $table->timestamp('whatsapp_opted_out_at')->nullable();
            $table->string('source')->default('website');
            $table->boolean('is_demo')->default(false);
            $table->timestamps();
        });

        Schema::create('promotions', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->text('description')->nullable();
            $table->unsignedTinyInteger('discount_percent');
            $table->date('starts_on');
            $table->date('ends_on');
            $table->boolean('is_active')->default(false);
            $table->boolean('applies_to_all')->default(true);
            $table->string('note')->nullable();
            $table->timestamps();
        });

        Schema::create('promotion_service', function (Blueprint $table) {
            $table->foreignId('promotion_id')->constrained()->cascadeOnDelete();
            $table->foreignId('service_id')->constrained()->cascadeOnDelete();
            $table->primary(['promotion_id', 'service_id']);
        });

        Schema::create('appointments', function (Blueprint $table) {
            $table->id();
            $table->string('reference', 16)->unique();
            $table->foreignId('customer_id')->constrained()->cascadeOnDelete();
            $table->foreignId('service_id')->nullable()->constrained()->nullOnDelete();
            $table->string('service_name');
            $table->dateTime('starts_at');
            $table->dateTime('ends_at');
            $table->unsignedSmallInteger('duration_minutes');
            $table->unsignedInteger('price_quoted')->nullable();
            $table->foreignId('promotion_id')->nullable()->constrained()->nullOnDelete();
            $table->unsignedTinyInteger('discount_percent')->nullable();
            $table->string('status')->default('pending');
            $table->string('source')->default('website');
            $table->text('customer_notes')->nullable();
            $table->text('internal_notes')->nullable();
            $table->timestamp('confirmed_at')->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->timestamp('cancelled_at')->nullable();
            $table->string('cancellation_reason')->nullable();
            $table->dateTime('previous_starts_at')->nullable();
            $table->dateTime('follow_up_at')->nullable();
            $table->boolean('is_demo')->default(false);
            $table->timestamps();

            $table->index(['starts_at', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('appointments');
        Schema::dropIfExists('promotion_service');
        Schema::dropIfExists('promotions');
        Schema::dropIfExists('customers');
    }
};
