// Sample records remain illustrative. Local records carry no photos; real photos come from the API.
// Confirm model year and ordering details with Manly Motorrad.
export type SampleProduct = {
  id: string;
  name: string;
  category: string;
  fitment: string;
  illustration: "fender" | "guard" | "panel";
  reference?: string;
};

export const products: SampleProduct[] = [
  {
    id: "re-cafe-side-panels",
    name: "Carbon café-racer side panels",
    category: "Tank & trim",
    fitment: "Royal Enfield Interceptor 650 · Continental GT 650",
    illustration: "panel",
  },
  {
    "id": "re-scram-exhaust",
    "name": "Scram exhaust assembly",
    "category": "Exhaust",
    "fitment": "Royal Enfield Interceptor 650 · Continental GT 650",
    "illustration": "guard"
  },
  {
    "id": "re-custom-upper-tree",
    "name": "Custom upper tree",
    "category": "Steering & controls",
    "fitment": "Royal Enfield Interceptor 650 · Continental GT 650",
    "illustration": "guard"
  },
  {
    "id": "re-carbon-heel-guard",
    "name": "Carbon-fibre heel guard",
    "category": "Protection",
    "fitment": "Royal Enfield Interceptor 650 · Continental GT 650",
    "illustration": "guard"
  },
  {
    id: "re-interceptor-vented-side-panels",
    name: "Vented carbon-fibre side panels",
    category: "Tank & trim",
    fitment: "Royal Enfield Interceptor 650",
    illustration: "panel",
  },
  { id: "manly-heat-shield", name: "Heat shield", category: "Exhaust", fitment: "", illustration: "guard",
    reference: "https://www.instagram.com/stories/highlights/17879836488437145/" },
  { id: "manly-carbon-full-fairing", name: "Carbon-fibre full fairing", category: "Bodywork", fitment: "", illustration: "panel",
    reference: "https://www.instagram.com/stories/highlights/17929738473171048/" },
  { id: "manly-oil-cooler-guard", name: "Oil cooler guard", category: "Protection", fitment: "", illustration: "guard",
    reference: "https://www.instagram.com/stories/highlights/18065769662183735/" },
  { id: "manly-carbon-tank-project", name: "Carbon-fibre tank project", category: "Tank & trim", fitment: "", illustration: "panel",
    reference: "https://www.instagram.com/stories/highlights/18112938892591793/" },
  { id: "manly-tail-light-project", name: "Tail light project", category: "Bodywork", fitment: "", illustration: "guard",
    reference: "https://www.instagram.com/stories/highlights/18435809797097769/" },
  { id: "sample-01", name: "Carbon front fender", category: "Bodywork", fitment: "BMW S 1000 RR · 2020–2022", illustration: "fender" },
  { id: "sample-02", name: "Carbon tank cover", category: "Tank & trim", fitment: "Ducati Panigale V4 · 2022–2024", illustration: "panel" },
  { id: "sample-03", name: "Carbon heel guards", category: "Protection", fitment: "Kawasaki Ninja ZX-10R · 2021–2024", illustration: "guard" },
  { id: "sample-04", name: "Carbon rear hugger", category: "Bodywork", fitment: "BMW S 1000 RR · 2020–2022", illustration: "fender" },
  { id: "sample-05", name: "Carbon side panels", category: "Tank & trim", fitment: "Ducati Panigale V4 · 2022–2024", illustration: "panel" },
  { id: "sample-06", name: "Carbon chain guard", category: "Protection", fitment: "Kawasaki Ninja ZX-10R · 2021–2024", illustration: "guard" },
];
