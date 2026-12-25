import {productSchema} from '../../seo'
export function getProductSchemaData(product){
 return product ? productSchema(product) : null
}
