const mongoose = require('mongoose');
const slugify = require('slugify')

const subCategorySchema = new mongoose.Schema({
    parentCategorySlug: String,
    name: {
        type: String,
        required: true,
        unique: true
    },
    slug: {
        type: String,
        unique: true
    },
    category: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Categories',
        required: true,
        lowercase: true
    },
    image: {
        type: String,
        default: ""
    },
    imagePublicId: {
        type: String,
        default: ""
    },
    metaDescription: {
        type: String,
        default: ""
    }
}, { timestamps: true });

subCategorySchema.pre('save', function (next) {
    if (this.isModified('name')) {
        this.slug = slugify(this.name, { lower: true, strict: true });
    }
    next();
});

const SubCategory = mongoose.model('SubCategory', subCategorySchema, require('../services/imsCatalog').enabled ? require('../services/imsCatalog').collections.subs : undefined);
module.exports = SubCategory;
