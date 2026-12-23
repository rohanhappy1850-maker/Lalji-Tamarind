/* Gallery page: real stock photos with lightbox (openPhoto comes from main.js). */
(function () {
  "use strict";

  const GALLERY = [
    ["images/01-bulk-seeded-box.jpg", "Bulk Box — Whole Tamarind Pods with Seeds"],
    ["images/03-export-carton-10kg.jpg", "Export Carton 10kg — Printed Label Packing"],
    ["images/07-alrayian-packets.jpg", "Alrayian Tamarind Retail Packets"],
    ["images/10-seedless-slabs.jpg", "Seedless Tamarind Slabs"],
    ["images/17-block-dark-hand.jpg", "Dark Tamarind Block — Size in Hand"],
    ["images/05-block-seeded.jpg", "Tamarind Block with Seeds"],
    ["images/13-brown-blocks-stack.jpg", "Brown Blocks — Bulk Ready Stack"],
    ["images/18-warehouse-cartons.jpg", "Warehouse — Alrayian Cartons in Ready Stock"],
    ["images/16-alrayian-carton-packets.jpg", "Packets Packed in Export Carton"],
    ["images/09-seedless-slabs-stack.jpg", "Seedless Slabs — Packed in Complete Rows"],
    ["images/14-block-red.jpg", "Red Tamarind Block"],
    ["images/15-seedless-slabs-row.jpg", "Seedless Slabs — Neatly Packed in Rows"]
  ];

  const grid = document.getElementById("galGrid");
  if (!grid) return;

  grid.innerHTML = GALLERY.map(function (g, i) {
    return (
      '<figure onclick="openGalleryPhoto(' + i + ')" tabindex="0" role="button" aria-label="View ' + g[1] + '">' +
      '<img src="' + g[0] + '" alt="' + g[1] + '" loading="lazy" onerror="this.parentElement.style.display=\'none\'">' +
      "<figcaption>" + g[1] + "</figcaption></figure>"
    );
  }).join("");

  window.openGalleryPhoto = function (index) {
    const item = GALLERY[index];
    if (item) openPhoto(item[0], item[1]);
  };
})();
