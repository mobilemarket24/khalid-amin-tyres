import wheels from "./wheels24.json";
export const wheels24 = wheels;
export type Wheel24 = (typeof wheels24)[number];
export const wheel24For = (slug: string) => wheels24.find(w => w.slug === slug);
export const wheel24Variants = (model: string) => wheels24.filter(w => w.model === model);
export const wheel24Collection = (ar: boolean) => (ar ? "/ar" : "") + "/rims/24-inch/";
export const wheel24Detail = (ar: boolean, slug: string) => (ar ? "/ar" : "") + "/products/" + slug + "/";
