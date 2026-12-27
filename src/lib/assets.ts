import heroMarketDining from '../assets/images/hero_market_dining_1798350513706.jpg';
import productArtisanCoffee from '../assets/images/product_artisan_coffee_1798350515012.jpg';
import productHeadphones from '../assets/images/product_electronics_headphones_1798350515516.jpg';
import productFilterCoffee from '../assets/images/product_filter_coffee_1798351782570.jpg';
import productForestHoney from '../assets/images/product_forest_honey_1798351783700.jpg';
import productHomeEssentials from '../assets/images/product_home_essentials_1798350513779.jpg';
import productTableRunner from '../assets/images/product_table_runner_1798351783162.jpg';
import productTadkaPan from '../assets/images/product_tadka_pan_1798351782948.jpg';
import productUsbcCable from '../assets/images/product_usbc_cable_1798351783105.jpg';
import restaurantBiryani from '../assets/images/restaurant_biryani_feast_1798350513340.jpg';
import restaurantBakehouse from '../assets/images/restaurant_kora_bakehouse_1798351784601.jpg';
import restaurantDosa from '../assets/images/restaurant_south_indian_dosa_1798350515275.jpg';

const BUNDLED_MAP: Record<string, string> = {
  '/src/assets/images/hero_market_dining_1798350513706.jpg': heroMarketDining,
  '/src/assets/images/product_artisan_coffee_1798350515012.jpg': productArtisanCoffee,
  '/src/assets/images/product_electronics_headphones_1798350515516.jpg': productHeadphones,
  '/src/assets/images/product_filter_coffee_1798351782570.jpg': productFilterCoffee,
  '/src/assets/images/product_forest_honey_1798351783700.jpg': productForestHoney,
  '/src/assets/images/product_home_essentials_1798350513779.jpg': productHomeEssentials,
  '/src/assets/images/product_table_runner_1798351783162.jpg': productTableRunner,
  '/src/assets/images/product_tadka_pan_1798351782948.jpg': productTadkaPan,
  '/src/assets/images/product_usbc_cable_1798351783105.jpg': productUsbcCable,
  '/src/assets/images/restaurant_biryani_feast_1798350513340.jpg': restaurantBiryani,
  '/src/assets/images/restaurant_kora_bakehouse_1798351784601.jpg': restaurantBakehouse,
  '/src/assets/images/restaurant_south_indian_dosa_1798350515275.jpg': restaurantDosa,
};

export const BUNDLED_HERO_IMAGE = heroMarketDining;

export function resolveImageUrl(url?: string): string {
  if (!url) return '';
  return BUNDLED_MAP[url] || url;
}

export const ASSET_URLS = {
  hero: '/src/assets/images/hero_market_dining_1798350513706.jpg',
  headphones: '/src/assets/images/product_electronics_headphones_1798350515516.jpg',
  pourOver: '/src/assets/images/product_artisan_coffee_1798350515012.jpg',
  oliveOil: '/src/assets/images/product_home_essentials_1798350513779.jpg',
  filterCoffee: '/src/assets/images/product_filter_coffee_1798351782570.jpg',
  tableRunner: '/src/assets/images/product_table_runner_1798351783162.jpg',
  usbcCable: '/src/assets/images/product_usbc_cable_1798351783105.jpg',
  forestHoney: '/src/assets/images/product_forest_honey_1798351783700.jpg',
  tadkaPan: '/src/assets/images/product_tadka_pan_1798351782948.jpg',
  biryani: '/src/assets/images/restaurant_biryani_feast_1798350513340.jpg',
  dosa: '/src/assets/images/restaurant_south_indian_dosa_1798350515275.jpg',
  bakehouse: '/src/assets/images/restaurant_kora_bakehouse_1798351784601.jpg',
};
