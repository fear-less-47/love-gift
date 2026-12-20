/* =====================================================
   YOUR FLOWER & MUSIC LIBRARY
   Put image files in  assets/flowers/   and list them here.
   Transparent PNGs look best.
   ===================================================== */
window.LIBRARY = {

  // Flowers that rain down at the start + spin in the loading wreath
  // (single flower heads, seen from the top, look best)
  blooms: [
    { id: "red-hibiscus",   name: "Red hibiscus",   src: "assets/flowers/red-hibiscus.webp" },
    { id: "pink-blossom",   name: "Pink blossom",   src: "assets/flowers/pink-blossom.webp" },
    { id: "white-dahlia",   name: "White dahlia",   src: "assets/flowers/white-dahlia.webp" },
    { id: "orange-gerbera", name: "Orange gerbera", src: "assets/flowers/orange-gerbera.webp" },
  ],

  // Flowers WITH branches/stems — hang in the top corner of the page
  branches: [
    { id: "blue-blossom",      name: "Blue blossom",  src: "assets/flowers/blue-blossom.webp" },
    { id: "white-jasmine",     name: "White jasmine", src: "assets/flowers/white-jasmine.webp" },
    { id: "orange-white-vine", name: "Flower vine",   src: "assets/flowers/orange-white-vine.webp" },
  ],

  // Background songs clients can pick (put mp3 files in assets/music/)
  music: [
    // { id: "song1", name: "Soft piano", src: "assets/music/soft-piano.mp3" },
  ]
};
