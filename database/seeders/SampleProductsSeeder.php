<?php

namespace Database\Seeders;

use App\Models\Product;
use App\Models\User;
use Illuminate\Database\Seeder;

/**
 * LOCAL DEMO: sample crops for Aling Rosa Farm with stock photos (storage/app/public/products/*.jpg).
 * Safe to run again: it updates by name. Run: php artisan db:seed --class=SampleProductsSeeder
 */
class SampleProductsSeeder extends Seeder
{
    public function run(): void
    {
        abort_unless(app()->environment('local'), 403, 'Sample products are for local use only.');

        $farmer = User::where('role', 'farmer')->where('name', 'Aling Rosa Farm')->first() ?? User::where('role', 'farmer')->first();
        abort_unless($farmer, 500, 'No farmer account found.');

        // name => [category, base unit, price, stock, kg per base unit, other units (how many base units each), description, harvest in days, photo]
        $rows = [
            'Native Chicken' => ['Meat and Poultry', 'kg', 280, 30, 1, ['pack' => 1], 'Free-range, dressed to order.', 4, 'native-chicken-ph'],
            'Farm Eggs (Large)' => ['Eggs', 'piece', 9, 300, 0.06, ['tray' => 30], 'Fresh daily eggs.', 0, 'farm-eggs'],
            'Organic Kangkong' => ['Vegetables', 'kg', 40, 40, 1, ['bundle' => 0.5], 'Pesticide-free water spinach.', 2, 'organic-kangkong'],
            'Brown Rice' => ['Rice and Grains', 'kg', 70, 500, 1, ['sack' => 25], 'Unpolished local rice.', 0, 'brown-rice'],
            'Lakatan Bananas' => ['Fruits', 'kg', 55, 120, 1, ['box' => 15], 'Sweet, ripe-on-the-stalk lakatan.', 10, 'lakatan-bananas'],
            'Sweet Pineapple' => ['Fruits', 'piece', 45, 150, 1.5, ['box' => 10], 'Juicy, low-acid pineapple.', 21, 'sweet-pineapple'],
            'Native Eggplant' => ['Vegetables', 'kg', 70, 60, 1, ['bundle' => 0.5], 'Long purple talong, picked fresh.', 3, 'native-eggplant'],
            'Sweet Corn' => ['Vegetables', 'kg', 50, 200, 1, ['bag' => 10], 'Tender yellow corn, boil or grill.', 14, 'sweet-corn'],
            'Fresh Bangus' => ['Fish and Seafood', 'kg', 180, 50, 1, ['pack' => 1], 'Farm-raised milkfish, cleaned on request.', 5, 'fresh-bangus'],
            'Native Garlic' => ['Herbs and Spices', 'kg', 220, 40, 1, ['pack' => 0.5], 'Small, strong-flavored native bulbs.', 0, 'native-garlic'],
            'Carabao Milk' => ['Dairy Products', 'liter', 120, 60, 1.03, ['pack' => 2], 'Rich, fresh carabao milk, chilled.', 1, 'carabao-milk'],
            'String Beans (Sitaw)' => ['Vegetables', 'kg', 65, 45, 1, ['bundle' => 0.5], 'Crisp long beans, sold by the bundle or kilo.', 6, 'sitaw'],
        ];

        foreach ($rows as $name => [$category, $unit, $price, $stock, $kg, $options, $text, $days, $photo]) {
            Product::updateOrCreate(
                ['user_id' => $farmer->id, 'name' => $name],
                [
                    'category' => $category, 'unit' => $unit, 'price' => $price, 'stock' => $stock, 'kg_per_base' => $kg,
                    'unit_options' => $options, 'description' => $text, 'harvest_date' => now()->addDays($days)->toDateString(),
                    'status' => 'active', 'photo_path' => "products/{$photo}.jpg", 'size' => $category === 'Eggs' ? 'Large' : null,
                ]
            );
        }
    }
}
