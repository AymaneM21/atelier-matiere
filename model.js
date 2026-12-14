
function selectRegion(pixels, w, h, start, threshold) {
  // Étape 2 : renvoyer un Uint8Array binaire de taille w*h.
  const mask = new Uint8Array(w * h);           // 0 partout : rien n'est modifiable
  const queue = new Int32Array(w * h);          // file FIFO (chaque pixel y entre au plus une fois)
  let head = 0, tail = 0;

  // Couleur du pixel de départ : on compare TOUJOURS à elle (évite la dérive)
  const r0 = pixels[4 * start], g0 = pixels[4 * start + 1], b0 = pixels[4 * start + 2];
  const limit = threshold * threshold;

  mask[start] = 1;                              // marqué dès l'entrée dans la file
  queue[tail++] = start;

  while (head < tail) {
    const i = queue[head++];
    const x = i % w, y = (i - x) / w;
    // voisins gauche, droite, haut, bas, en respectant les bords de ligne
    const neighbors = [];
    if (x > 0) neighbors.push(i - 1);
    if (x < w - 1) neighbors.push(i + 1);
    if (y > 0) neighbors.push(i - w);
    if (y < h - 1) neighbors.push(i + w);

    for (const n of neighbors) {
      if (mask[n]) continue;                    // déjà visité
      const dr = pixels[4 * n] - r0;
      const dg = pixels[4 * n + 1] - g0;
      const db = pixels[4 * n + 2] - b0;
      if (dr * dr + dg * dg + db * db <= limit) {
        mask[n] = 1;
        queue[tail++] = n;
      }
    }
  }
  return mask;
}


function composite(source, candidate, mask) {
  // Étape 3 : conserver la source hors du masque.
  const out = new Uint8ClampedArray(source);    // copie : source reste intacte
  for (let i = 0; i < mask.length; i++) {
    if (mask[i] === 1) {
      out[4 * i] = candidate[4 * i];
      out[4 * i + 1] = candidate[4 * i + 1];
      out[4 * i + 2] = candidate[4 * i + 2];
      // out[4*i+3] (alpha) reste celui de la source
    }
  }
  return out;
}
 

function overlap(predicted, expected) {
  // Étape 4 : calculer intersection / union.
  let inter = 0, union = 0;
  const n = Math.max(predicted.length, expected.length);
  for (let i = 0; i < n; i++) {
    const p = predicted[i] ? 1 : 0, e = expected[i] ? 1 : 0;
    if (p && e) inter++;
    if (p || e) union++;
  }
  return union === 0 ? 1 : inter / union;
}