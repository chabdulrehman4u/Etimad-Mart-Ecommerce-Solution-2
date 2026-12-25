const { SitemapStream, streamToPromise } = require('sitemap');
const { Readable } = require('stream');
const Product = require('../models/product'); 
const Category = require('../models/category');
const SubCategory = require('../models/subCategory');

const generateSitemap = async (req, res) => {
    try { 
        const hostname='https://etimadmart.com';
        const links=[{url:'/'},{url:'/shop'},{url:'/blogs'},{url:'/contact'}];
        const pages=await require('../models/dynamicPage').find({isPublished:true},'slug').lean();
        for(const p of pages)if(/^[a-z0-9-]+$/.test(p.slug)&&p.slug!=='contact-us'&&! /^(admin|login|signup|cart|checkout|account|order-history|search|edit-product|add-product)/.test(p.slug)&&!links.some(l=>l.url==='/'+p.slug))links.push({url:'/'+p.slug});
        for(const post of await require('../models/blog').find({isPublished:true},'slug publishedAt'))links.push({url:'/blogs/'+post.slug,lastmod:post.publishedAt});
        for(const b of await require('../models/brand').find({},'slug'))links.push({url:'/brand/'+b.slug});
        
        const products = await Product.find({}, 'slug contentModified images'); // Fetch only slug and updatedAt fields
        products.forEach(product => {
            links.push({ 
                url: `/product/${product.slug}`,
                changefreq: 'weekly',
                priority: 0.7,
                lastmod: product.contentModified,
                img: product.images?.filter(image => image.url).map(image => ({ url: image.url })) // adjust as per your schema
            }); 
        });

        // Fetch categories
        const categories = await Category.find({}, 'slug');
        categories.forEach(category => {
            links.push({
                url: `/category/${category.slug}`,
                changefreq: 'weekly',
                priority: 0.7,
            });
        });

        // Fetch subcategories
        const subcategories = await SubCategory.find({}, 'slug parentCategorySlug category').populate('category', 'slug');
        subcategories.forEach(sub => {
            const parent = sub.category?.slug || sub.parentCategorySlug;
            if (!parent || !sub.slug) return;
            links.push({
                url: `/category/${parent}/subcategory/${sub.slug}`,
                changefreq: 'weekly',
                priority: 0.6,
            });
        });

        const sitemapStream = new SitemapStream({ hostname });

        // Set the content type header before piping the stream
        res.setHeader('Content-Type', 'application/xml');

        const xml=await streamToPromise(Readable.from(links).pipe(sitemapStream));
        res.send(xml);



    } catch (error) {
        console.error("Error generating sitemap:", error);
        // Only send error response if headers haven't been sent yet
        if (!res.headersSent) {
            res.status(500).json({ message: 'Failed to generate sitemap' });
        }
    }
};



module.exports = { generateSitemap };