import React from 'react'
import {Helmet} from 'react-helmet-async'
import {business,address,json,origin} from '../../seo'
export default function Contact(){
 return <main className="max-w-4xl mx-auto px-6 py-12">
 <Helmet><title>Contact Etimad Mart | Zahir Pir</title><link rel="canonical" href={origin+'/contact'}/>
 <meta name="description" content={'Visit '+address+' or call 0307-1111832 for product and order support.'}/>
 <script type="application/ld+json">{json(business)}</script></Helmet>
 <h1 className="font-bold text-3xl mb-6">Contact Etimad Mart</h1>
 <address className="not-italic text-lg">{address}</address>
 <p className="my-5">For product questions or help with an order, call <a className="underline" href="tel:+923071111832">0307-1111832</a> or email <a className="underline" href="mailto:info@etimadmart.com">info@etimadmart.com</a>.</p>
 <a className="text-green-800 underline" href="https://wa.me/923071111832">Chat on WhatsApp</a></main>
}
