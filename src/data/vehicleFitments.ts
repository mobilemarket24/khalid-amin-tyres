// Selected UAE configurations from official manufacturer and distributor specifications.
// Keep manufacturer specifications separate from changing product availability.
export const documents = {
  "nissan": "https://en.nissan-dubai.com/vehicles/new/allnewpatrol/specifications.html",
  "lc": "https://dam.alfuttaim.com/wps/wcm/connect/f8d2296b-b53a-48a7-a67b-f03425fa365a/TY%2BLand%2BCruiser%2BSS%2BWEB%2B23%2BLC%2B5%2BDR%2BP%2B4.0L%2BAT%2BEXR%2BGXR%2BVXR%2BRA%2B%28JAN%29.pdf?MOD=AJPERES#page=1",
  "camry": "https://dam.alfuttaim.com/wps/wcm/connect/ebe3ed8a-120c-45b9-814b-de0aea6659a3/2113202411%2BTY%2BCamry%2BSS%2BSR%2B25%2BCA%2BSDN%2BP%2B2.5L%2BAT%2BE%2BXLE%2BGLE%2BRA.pdf?MOD=AJPERES#page=1",
  "hybrid": "https://dam.alfuttaim.com/wps/wcm/connect/b511d1a5-330c-4fec-afaa-28ce5856b616/TY%2BCamry%2BHybrid%2BSS%2BSR%2B25%2BCA%2BSDN%2BH%2B2.5L%2BCVT%2BXLE%2BGLE%2BRA%2B%282%29.pdf?MOD=AJPERES#page=1",
  "tesla": "https://www.tesla.com/ownersmanual/model3/en_ae/GUID-FDDB10EF-FFA9-46EB-B8CC-03614AE92B6B.html",
  "my": "https://www.tesla.com/ownersmanual/2020_2024_modely/en_ae/GUID-FDDB10EF-FFA9-46EB-B8CC-03614AE92B6B.html",
  "newY": "https://www.tesla.com/ownersmanual/modely/en_ae/GUID-FDDB10EF-FFA9-46EB-B8CC-03614AE92B6B.html"
} as const;

export type FactoryOption = {
  id: string;
  make: string;
  model: string;
  years: number[];
  trim: string;
  front: string;
  rear?: string;
  frontSpec?: string;
  rearSpec?: string;
  source: keyof typeof documents;
};

function family(make: string, model: string, years: number[], source: FactoryOption["source"]) {
  return (id: string, trim: string, front: string, rear?: string, frontSpec?: string, rearSpec?: string): FactoryOption =>
    ({ id, make, model, years, trim, front, rear, frontSpec, rearSpec, source });
}
const patrol = family("Nissan", "Patrol", [2025, 2026], "nissan");
const lc = family("Toyota", "Land Cruiser", [2026], "lc");
const petrol = family("Toyota", "Camry", [2026], "camry");
const hybrid = family("Toyota", "Camry", [2026], "hybrid");
const m3 = family("Tesla", "Model 3", [2024, 2025, 2026], "tesla");
const y = family("Tesla", "Model Y", [2022, 2023, 2024], "my");
const refresh = family("Tesla", "Model Y", [2025, 2026], "newY");

export const vehicleFitments = [
  patrol("xe", "Y63 · XE · 18″", "265/70R18"),
  patrol("city", "Y63 · SE Platinum City · 20″", "275/60R20"),
  patrol("le", "Y63 · LE Platinum City · 22″", "275/50R22"),
  lc("exr", "4.0L V6 EXR · 18″", "265/65R18"),
  lc("gxr", "4.0L V6 GXR · 20″", "265/55R20"),
  lc("vxr", "4.0L V6 VXR · 20″", "265/55R20"),
  petrol("px", "2.5L Petrol XLE · 17″", "215/55R17"),
  petrol("pg", "2.5L Petrol GLE · 18″", "235/45R18"),
  petrol("ps", "2.5L Petrol Sport · 18″", "235/45R18"),
  hybrid("hx", "2.5L Hybrid XLE · 17″", "215/55R17"),
  hybrid("hg", "2.5L Hybrid GLE · 18″", "235/45R18"),
  hybrid("hs", "2.5L Hybrid Sport · 18″", "235/45R18"),
  hybrid("hl", "2.5L Hybrid Limited · 18″", "235/45R18"),
  m3("m318", "Highland · 18″", "235/45R18"),
  m3("m319", "Highland · 19″", "235/40R19"),
  m3("performance", "Highland Performance · 20″", "235/35R20", "275/30R20"),
  y("y19", "Model Y · 19″", "255/45R19", undefined, "XL"),
  y("y20", "Model Y · 20″", "255/40R20", undefined, "XL"),
  y("y21", "Model Y · 21″", "255/35R21", "275/35R21", "XL", "XL"),
  refresh("r19", "Juniper · 5 seats · 19″", "255/45R19", undefined, "104H XL"),
  refresh("r20", "Juniper · 5 seats · 20″", "255/40R20", undefined, "101H XL / 104H XL"),
  refresh("r21", "Juniper Performance · 21″", "255/35R21", "275/35R21", "98W XL", "103W XL"),
];
