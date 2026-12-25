import {listSchema,canonical} from '../../seo'
export default function getSchema({name,products=[]}){
 return listSchema(name,new URL(canonical()).pathname,products)
}
