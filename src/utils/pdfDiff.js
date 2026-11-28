/* ==========================================
   PDF Diff Utility (Cross-Page Linear-Space LCS & Box Merging)
   ========================================== */

/**
 * Extract word tokens with approximate PDF user-space bounding boxes and pageNum.
 */
export async function extractPageTokens(pdfDoc, pageNum) {
  const page = await pdfDoc.getPage(pageNum);
  const content = await page.getTextContent();
  const tokens = [];

  for (const item of content.items) {
    const str = item.str;
    if (!str || !str.trim()) continue;

    const tx = item.transform[4];
    const ty = item.transform[5];
    const fontHeight = Math.hypot(item.transform[2], item.transform[3]) || item.height || 10;
    const totalWidth = item.width || 0;
    const totalLen = str.length;

    const regex = /\S+/g;
    let match;
    while ((match = regex.exec(str)) !== null) {
      const word = match[0];
      const startRatio = totalLen > 0 ? match.index / totalLen : 0;
      const widthRatio = totalLen > 0 ? word.length / totalLen : 1;

      tokens.push({
        pageNum,
        text: word,
        x: tx + totalWidth * startRatio,
        y: ty - fontHeight * 0.2,
        width: Math.max(totalWidth * widthRatio, 4),
        height: fontHeight * 1.15,
      });
    }
  }
  return tokens;
}

/**
 * Compute 1D LCS length row for oldSlice[oStart..oEnd) vs newSlice[nStart..nEnd).
 */
function lcsLengthRow(oldTokens, oStart, oEnd, newTokens, nStart, nEnd, reverse) {
  const m = nEnd - nStart;
  let prev = new Uint32Array(m + 1);
  let curr = new Uint32Array(m + 1);
  const n = oEnd - oStart;

  for (let i = 1; i <= n; i++) {
    const oldText = reverse ? oldTokens[oEnd - i].text : oldTokens[oStart + i - 1].text;
    for (let j = 1; j <= m; j++) {
      const newText = reverse ? newTokens[nEnd - j].text : newTokens[nStart + j - 1].text;
      if (oldText === newText) {
        curr[j] = prev[j - 1] + 1;
      } else {
        curr[j] = prev[j] >= curr[j - 1] ? prev[j] : curr[j - 1];
      }
    }
    const tmp = prev;
    prev = curr;
    curr = tmp;
    curr.fill(0);
  }
  return prev;
}

/**
 * Linear-space Hirschberg LCS: marks matched indices in `matchedNew` Set.
 */
function hirschberg(oldTokens, oStart, oEnd, newTokens, nStart, nEnd, matchedNew) {
  // Trim matching prefix & suffix first for speed
  while (oStart < oEnd && nStart < nEnd && oldTokens[oStart].text === newTokens[nStart].text) {
    matchedNew.add(nStart);
    oStart++;
    nStart++;
  }
  while (oStart < oEnd && nStart < nEnd && oldTokens[oEnd - 1].text === newTokens[nEnd - 1].text) {
    matchedNew.add(nEnd - 1);
    oEnd--;
    nEnd--;
  }

  const n = oEnd - oStart;
  const m = nEnd - nStart;
  if (n === 0 || m === 0) return;

  if (n === 1) {
    const target = oldTokens[oStart].text;
    for (let j = nStart; j < nEnd; j++) {
      if (newTokens[j].text === target) {
        matchedNew.add(j);
        break;
      }
    }
    return;
  }

  const mid = oStart + Math.floor(n / 2);
  const leftScores = lcsLengthRow(oldTokens, oStart, mid, newTokens, nStart, nEnd, false);
  const rightScores = lcsLengthRow(oldTokens, mid, oEnd, newTokens, nStart, nEnd, true);

  let bestK = 0;
  let bestScore = -1;
  for (let k = 0; k <= m; k++) {
    const score = leftScores[k] + rightScores[m - k];
    if (score > bestScore) {
      bestScore = score;
      bestK = k;
    }
  }

  hirschberg(oldTokens, oStart, mid, newTokens, nStart, nStart + bestK, matchedNew);
  hirschberg(oldTokens, mid, oEnd, newTokens, nStart + bestK, nEnd, matchedNew);
}

/**
 * Full-document LCS diff: returns array of tokens in `newTokens` that are added or changed,
 * handling text that reflows across page boundaries.
 */
export function computeChangedTokens(oldTokens, newTokens) {
  const matchedNew = new Set();
  hirschberg(oldTokens, 0, oldTokens.length, newTokens, 0, newTokens.length, matchedNew);

  const changed = [];
  for (let k = 0; k < newTokens.length; k++) {
    if (!matchedNew.has(k)) changed.push(newTokens[k]);
  }
  return changed;
}

/**
 * Merge adjacent highlight boxes on the same line for cleaner visuals and add padding.
 */
export function mergeHighlightBoxes(boxes) {
  if (boxes.length === 0) return [];
  const merged = [{ ...boxes[0] }];
  for (let i = 1; i < boxes.length; i++) {
    const prev = merged[merged.length - 1];
    const curr = boxes[i];
    const sameLine = Math.abs(prev.y - curr.y) < Math.max(prev.height, curr.height) * 0.5;
    const closeHoriz = curr.x - (prev.x + prev.width) < prev.height * 0.8 && curr.x >= prev.x;
    if (sameLine && closeHoriz) {
      const right = Math.max(prev.x + prev.width, curr.x + curr.width);
      prev.width = right - prev.x;
      prev.height = Math.max(prev.height, curr.height);
      prev.y = Math.min(prev.y, curr.y);
    } else {
      merged.push({ ...curr });
    }
  }
  return merged.map((box) => {
    const padX = Math.max(box.height * 0.28, 3.5);
    const padY = Math.max(box.height * 0.22, 2.5);
    return {
      x: Math.max(0, box.x - padX),
      y: Math.max(0, box.y - padY),
      width: box.width + padX * 2,
      height: box.height + padY * 2,
    };
  });
}
