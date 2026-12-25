import {readFileSync,writeFileSync} from "node:fs";
import {seo,description,canonical,photo,usb} from "../src/kemei.js";

// Crawlers that do not run React need the product tags in the first response.
const image = "https://etimadmart.com"+photo(usb,"flat-lay");
const tags = {description, "og:type":"product", "og:title":seo, "og:url":canonical,
  "og:image":image,"og:image:width":"1200","og:image:height":"1200","og:description":description,
  "twitter:image":image,"twitter:title":seo,"twitter:description":description};
const page = readFileSync("dist/index.html","utf8")
  .replace(/<title>.*?<\/title>/,"<title>"+seo+"</title>")
  .replace(/<meta (name|property)="([^"]+)" content="[^"]*"\s*\/?>/g,(tag,kind,key)=>
    Object.hasOwn(tags,key)?'<meta data-rh="true" '+kind+'="'+key+'" content="'+tags[key]+'"/>':tag)
  .replace("</head>",'<link data-rh="true" rel="canonical" href="'+canonical+'"/></head>');
writeFileSync("dist/kemei.html",page);
