const mongoose = require('mongoose')

const brandSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        unique: true
    },
    slug: {
        type: String,
        required: true,
        unique: true
    },
    logo: {
        type: String
    },
    logo_public_id: {
        type: String
    },
    alt: {
        type: String,
        trim: true,
        default: ""
    },
}, { timestamps: true })

const ims = require('../services/imsCatalog');
const Brand = mongoose.model('Brand', brandSchema, ims.enabled ? ims.collections.brands : undefined)
module.exports = Brand;