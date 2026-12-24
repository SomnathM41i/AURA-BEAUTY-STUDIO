<?php

use App\Http\Controllers\Admin;
use App\Http\Controllers\BookingController;
use App\Http\Controllers\PublicSiteController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Public website
|--------------------------------------------------------------------------
*/
Route::controller(PublicSiteController::class)->group(function () {
    Route::get('/', 'home')->name('home');
    Route::get('/about', 'about')->name('about');
    Route::get('/services', 'services')->name('services');
    Route::get('/gallery', 'gallery')->name('gallery');
    Route::get('/contact', 'contact')->name('contact');
});

Route::controller(BookingController::class)->prefix('book')->name('booking.')->group(function () {
    Route::get('/', 'create')->name('create');
    Route::get('/month', 'month')->middleware('throttle:booking-lookup')->name('month');
    Route::get('/slots', 'slots')->middleware('throttle:booking-lookup')->name('slots');
    Route::post('/', 'store')->middleware('throttle:booking-submit')->name('store');
    Route::get('/confirmed/{reference}', 'confirmed')->middleware('signed')->name('confirmed');
});

/*
|--------------------------------------------------------------------------
| Salon admin (staff only)
|--------------------------------------------------------------------------
*/
Route::middleware(['auth'])->prefix('admin')->group(function () {
    // Name kept as "dashboard": the auth scaffolding redirects here after login.
    Route::get('/', Admin\DashboardController::class)->name('dashboard');

    Route::name('admin.')->group(function () {
        Route::get('appointments/calendar', [Admin\AppointmentController::class, 'calendar'])->name('appointments.calendar');
        Route::get('appointments/slots', [Admin\AppointmentController::class, 'slots'])->name('appointments.slots');
        Route::get('appointments', [Admin\AppointmentController::class, 'index'])->name('appointments.index');
        Route::post('appointments', [Admin\AppointmentController::class, 'store'])->name('appointments.store');
        Route::get('appointments/{appointment}', [Admin\AppointmentController::class, 'show'])->name('appointments.show');
        Route::patch('appointments/{appointment}/status', [Admin\AppointmentController::class, 'updateStatus'])->name('appointments.status');
        Route::patch('appointments/{appointment}/reschedule', [Admin\AppointmentController::class, 'reschedule'])->name('appointments.reschedule');
        Route::patch('appointments/{appointment}/notes', [Admin\AppointmentController::class, 'updateNotes'])->name('appointments.notes');
        Route::patch('appointments/{appointment}/follow-up', [Admin\AppointmentController::class, 'updateFollowUp'])->name('appointments.follow-up');
        Route::post('appointments/{appointment}/message', [Admin\AppointmentController::class, 'message'])->name('appointments.message');

        Route::get('customers/export', [Admin\CustomerController::class, 'export'])->middleware('password.confirm')->name('customers.export');
        Route::resource('customers', Admin\CustomerController::class);

        Route::get('services', [Admin\ServiceController::class, 'index'])->name('services.index');
        Route::post('services', [Admin\ServiceController::class, 'store'])->name('services.store');
        // POST + _method spoofing so image uploads work on update.
        Route::match(['put', 'post'], 'services/{service}', [Admin\ServiceController::class, 'update'])->name('services.update');
        Route::patch('services/{service}/toggle', [Admin\ServiceController::class, 'toggle'])->name('services.toggle');
        Route::delete('services/{service}', [Admin\ServiceController::class, 'destroy'])->name('services.destroy');
        Route::post('categories', [Admin\ServiceCategoryController::class, 'store'])->name('categories.store');
        Route::put('categories/{category}', [Admin\ServiceCategoryController::class, 'update'])->name('categories.update');
        Route::delete('categories/{category}', [Admin\ServiceCategoryController::class, 'destroy'])->name('categories.destroy');

        Route::resource('promotions', Admin\PromotionController::class)->only(['index', 'store', 'update', 'destroy']);

        Route::get('gallery', [Admin\GalleryController::class, 'index'])->name('gallery.index');
        Route::post('gallery', [Admin\GalleryController::class, 'store'])->name('gallery.store');
        Route::patch('gallery/{image}', [Admin\GalleryController::class, 'update'])->name('gallery.update');
        Route::delete('gallery/{image}', [Admin\GalleryController::class, 'destroy'])->name('gallery.destroy');

        Route::get('settings', [Admin\BusinessSettingsController::class, 'edit'])->name('settings.edit');
        Route::post('settings', [Admin\BusinessSettingsController::class, 'update'])->name('settings.update');

        Route::get('whatsapp', [Admin\WhatsAppController::class, 'index'])->name('whatsapp.index');
        Route::put('whatsapp/templates/{template}', [Admin\WhatsAppController::class, 'updateTemplate'])->name('whatsapp.templates.update');
        Route::put('whatsapp/automation', [Admin\WhatsAppController::class, 'updateAutomation'])->name('whatsapp.automation');
        Route::post('whatsapp/test', [Admin\WhatsAppController::class, 'test'])->middleware('throttle:10,1')->name('whatsapp.test');
        Route::post('whatsapp/dispatch', [Admin\WhatsAppController::class, 'dispatchDue'])->name('whatsapp.dispatch');
        Route::patch('whatsapp/messages/{message}', [Admin\WhatsAppController::class, 'updateMessage'])->name('whatsapp.messages.update');
    });
});

Route::redirect('/dashboard', '/admin');

require __DIR__.'/settings.php';
require __DIR__.'/auth.php';
