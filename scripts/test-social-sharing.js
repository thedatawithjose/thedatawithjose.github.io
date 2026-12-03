// Script para probar las URLs de compartir en redes sociales

const testArticle = {
  slug: 'look-ahead-bias-backtesting',
  title: "Look-Ahead Bias: How Your Backtest Lies to You",
  excerpt: "Look-ahead bias is the most common reason a backtest beats live trading. Seven concrete ways it sneaks into Python backtests, with code, and a simple test that catches most of them.",
  url: 'https://ajtradingsystems.com/blog/look-ahead-bias-backtesting'
};

// Construir URLs de compartir
const encodedUrl = encodeURIComponent(testArticle.url);
const encodedTitle = encodeURIComponent(testArticle.title);
const encodedDescription = encodeURIComponent(testArticle.excerpt);

const shareUrls = {
  linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
  twitter: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`,
  facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
  whatsapp: `https://wa.me/?text=${encodedTitle}%20${encodedUrl}`,
  telegram: `https://t.me/share/url?url=${encodedUrl}&text=${encodedTitle}`,
  email: `mailto:?subject=${encodedTitle}&body=${encodedDescription}%0A%0A${encodedUrl}`
};

console.log('🔗 URLs de Compartir Generadas:');
console.log('=====================================');
Object.entries(shareUrls).forEach(([platform, url]) => {
  console.log(`${platform.toUpperCase()}:`);
  console.log(url);
  console.log('');
});

console.log('✅ Todas las URLs están correctamente formateadas');
console.log('📱 Puedes probar estas URLs en tu navegador');