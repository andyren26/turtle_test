/**
 * 拖拉式積木程式編輯器（支援巢狀 for 迴圈與 if...else 真實縮排效果）
 * 支援滑鼠拖曳、觸控/點擊快速加入、縮排(⇥)/取消縮排(⇤)、參數下拉調整、上下微調與 Colab 程式碼預覽
 */
window.BlockEditor = (function () {
  let uidCounter = 1;
  let dragState = null;

  function makeUid() {
    return "blk_" + Date.now().toString(36) + "_" + (uidCounter++).toString(36);
  }

  function createBlockFromDef(def) {
    const params = {};
    (def.params || []).forEach((p) => {
      params[p.key] = p.default;
    });
    const blk = {
      uid: makeUid(),
      type: def.type,
      params,
    };
    if (def.kind === "container") {
      blk.children = [];
    } else if (def.kind === "if_else") {
      blk.children = [];
      blk.elseChildren = [];
    }
    return blk;
  }

  function findDef(question, type) {
    return (question.palette || []).find((p) => p.type === type);
  }

  function countTypeInTree(list, type) {
    let n = 0;
    for (const b of list || []) {
      if (b.type === type) n++;
      if (b.children) n += countTypeInTree(b.children, type);
      if (b.elseChildren) n += countTypeInTree(b.elseChildren, type);
    }
    return n;
  }

  /**
   * 遞迴尋找指定 uid 所在的陣列、索引與父層資訊
   */
  function findLocation(list, uid, parentInfo = null) {
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (b.uid === uid) return { list, index: i, block: b, parentInfo };
      if (b.children) {
        const res = findLocation(b.children, uid, { list, index: i, block: b, field: "children" });
        if (res) return res;
      }
      if (b.elseChildren) {
        const res = findLocation(b.elseChildren, uid, { list, index: i, block: b, field: "elseChildren" });
        if (res) return res;
      }
    }
    return null;
  }

  function containsUid(block, targetUid) {
    if (!block) return false;
    if (block.uid === targetUid) return true;
    if (block.children && block.children.some((c) => containsUid(c, targetUid))) return true;
    if (block.elseChildren && block.elseChildren.some((c) => containsUid(c, targetUid))) return true;
    return false;
  }

  function resolveContainerList(rootList, containerPath) {
    if (!containerPath || containerPath === "root") return rootList;
    const [uid, field] = containerPath.split(":");
    const loc = findLocation(rootList, uid);
    if (!loc) return null;
    if (field === "children") {
      if (!loc.block.children) loc.block.children = [];
      return loc.block.children;
    }
    if (field === "elseChildren") {
      if (!loc.block.elseChildren) loc.block.elseChildren = [];
      return loc.block.elseChildren;
    }
    return null;
  }

  function formatHeaderText(def, params) {
    let text = def.template;
    (def.params || []).forEach((p) => {
      const val = params && params[p.key] !== undefined ? params[p.key] : p.default;
      text = text.replace(`{${p.key}}`, val);
    });
    return text;
  }

  /**
   * 產生帶有精確縮排層級的程式碼行結構
   */
  function buildCodeLineObjects(question, blocks) {
    const lineObjs = [];
    (question.starterCode || []).forEach((line) => {
      lineObjs.push({ indent: 0, text: line, isStarter: true });
    });

    function walk(list, indent) {
      if (!list || list.length === 0) {
        if (indent > 0) {
          lineObjs.push({ indent, text: "# (請將積木拖曳到此縮排區)", isPlaceholder: true });
        }
        return;
      }
      for (const b of list) {
        const def = findDef(question, b.type);
        if (!def) continue;
        lineObjs.push({ indent, text: formatHeaderText(def, b.params), isStarter: false });
        if (def.kind === "container") {
          walk(b.children || [], indent + 1);
        } else if (def.kind === "if_else") {
          walk(b.children || [], indent + 1);
          lineObjs.push({ indent, text: def.elseLabel || "else:", isStarter: false });
          walk(b.elseChildren || [], indent + 1);
        }
      }
    }

    if (blocks && blocks.length > 0) {
      walk(blocks, 0);
    } else if (lineObjs.length === 0) {
      lineObjs.push({ indent: 0, text: "# 請從左側拖拉積木開始撰寫 Colab 程式", isPlaceholder: true });
    }
    return lineObjs;
  }

  /**
   * 將積木樹轉成純文字（標準 4 空白縮排，可直接貼到 Google Colab 執行）
   */
  function blocksToPython(question, blocks) {
    return buildCodeLineObjects(question, blocks)
      .map((l) => "    ".repeat(l.indent) + l.text)
      .join("\n");
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function highlightLine(text, isPlaceholder) {
    if (isPlaceholder || text.trim().startsWith("#")) {
      return `<span class="tok-comment">${escapeHtml(text)}</span>`;
    }
    if (text.trim().startsWith("!pip")) {
      return `<span class="tok-magic">${escapeHtml(text)}</span>`;
    }
    // 簡易安全語法上色（不影響空白縮排）
    const safe = escapeHtml(text);
    return safe
      .replace(/\b(import|as|for|in|if|else|range|int|input)\b/g, '<span class="tok-kw">$1</span>')
      .replace(/(&#39;[^&#]*&#39;|'[^']*')/g, '<span class="tok-str">$1</span>');
  }

  /**
   * 產生含真實 4 格縮排參考線與行號的 Google Colab 程式碼儲存格 HTML
   */
  function blocksToColabHtml(question, blocks) {
    const lines = buildCodeLineObjects(question, blocks);
    return lines
      .map((l, idx) => {
        let indentHtml = "";
        for (let k = 0; k < l.indent; k++) {
          indentHtml += `<span class="code-indent-guide">    </span>`;
        }
        const cls = l.isStarter ? "colab-line is-starter" : "colab-line";
        return (
          `<div class="${cls}">` +
          `<span class="colab-lineno">${idx + 1}</span>` +
          `<span class="colab-code-content">${indentHtml}${highlightLine(l.text, l.isPlaceholder)}</span>` +
          `</div>`
        );
      })
      .join("");
  }

  function buildTemplateFragment(def, block, onChange, readOnly) {
    const frag = document.createDocumentFragment();
    const parts = def.template.split(/(\{[a-zA-Z0-9_]+\})/g);

    parts.forEach((part) => {
      const match = part.match(/^\{([a-zA-Z0-9_]+)\}$/);
      if (match) {
        const key = match[1];
        const pDef = (def.params || []).find((p) => p.key === key);
        if (pDef && block) {
          const sel = document.createElement("select");
          sel.className = "block-param-select";
          sel.disabled = !!readOnly;
          pDef.options.forEach((opt) => {
            const o = document.createElement("option");
            o.value = opt;
            o.textContent = opt;
            if ((block.params?.[key] ?? pDef.default) === opt) {
              o.selected = true;
            }
            sel.appendChild(o);
          });
          ["mousedown", "pointerdown", "dragstart", "click"].forEach((ev) => {
            sel.addEventListener(ev, (e) => e.stopPropagation());
          });
          sel.addEventListener("change", (e) => {
            block.params[key] = e.target.value;
            onChange();
          });
          frag.appendChild(sel);
        } else if (pDef) {
          const pill = document.createElement("span");
          pill.className = "block-param-pill";
          pill.textContent = pDef.default;
          frag.appendChild(pill);
        }
      } else if (part) {
        const span = document.createElement("span");
        span.className = "block-code-text";
        span.textContent = part;
        frag.appendChild(span);
      }
    });
    return frag;
  }

  function render({
    paletteEl,
    workspaceEl,
    question,
    blocks,
    paletteOrder = null,
    readOnly = false,
    onChange,
  }) {
    // 1. 渲染積木庫（依隨機排列順序顯示，且不顯示左上角提示標籤）
    paletteEl.innerHTML = "";
    const basePalette = question.palette || [];
    let orderedPalette = basePalette;
    if (Array.isArray(paletteOrder) && paletteOrder.length > 0) {
      const byType = new Map(basePalette.map((d) => [d.type, d]));
      const arranged = [];
      paletteOrder.forEach((t) => {
        if (byType.has(t)) {
          arranged.push(byType.get(t));
          byType.delete(t);
        }
      });
      byType.forEach((d) => arranged.push(d));
      orderedPalette = arranged;
    }

    orderedPalette.forEach((def) => {
      const usedCount = countTypeInTree(blocks, def.type);
      const disabled = readOnly || (!def.reusable && usedCount > 0);

      const item = document.createElement("div");
      item.className = `palette-block cat-${def.category}${disabled ? " is-disabled" : ""}`;
      item.draggable = !disabled;
      item.dataset.blockType = def.type;

      const topRow = document.createElement("div");
      topRow.className = "block-row";

      const codeWrap = document.createElement("span");
      codeWrap.className = "block-code";
      codeWrap.appendChild(buildTemplateFragment(def, null, onChange, true));
      topRow.appendChild(codeWrap);

      if (!disabled) {
        const addBtn = document.createElement("button");
        addBtn.type = "button";
        addBtn.className = "palette-add-btn";
        addBtn.title = "點擊加入程式區";
        addBtn.textContent = "+";
        addBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          blocks.push(createBlockFromDef(def));
          onChange();
        });
        topRow.appendChild(addBtn);
      } else if (!readOnly) {
        const usedTag = document.createElement("span");
        usedTag.className = "used-badge";
        usedTag.textContent = "已加入";
        topRow.appendChild(usedTag);
      }

      item.appendChild(topRow);

      if (def.kind === "container") {
        const sub = document.createElement("div");
        sub.className = "palette-c-preview";
        sub.textContent = "↳ 內部縮排 4 格：可放入重複執行的積木";
        item.appendChild(sub);
      } else if (def.kind === "if_else") {
        const sub = document.createElement("div");
        sub.className = "palette-c-preview";
        sub.textContent = "↳ 含 if / else 兩個縮排區塊";
        item.appendChild(sub);
      }

      if (!disabled) {
        item.addEventListener("dragstart", (e) => {
          dragState = { source: "palette", defType: def.type };
          e.dataTransfer.effectAllowed = "copy";
          e.dataTransfer.setData("text/plain", def.type);
          item.classList.add("dragging");
        });
        item.addEventListener("dragend", () => {
          item.classList.remove("dragging");
          dragState = null;
          clearDropHighlights(workspaceEl);
        });
      }

      paletteEl.appendChild(item);
    });

    // 2. 渲染右側工作區
    workspaceEl.innerHTML = "";

    if (question.starterCode && question.starterCode.length > 0) {
      const starterWrap = document.createElement("div");
      starterWrap.className = "starter-code-box";
      const header = document.createElement("div");
      header.className = "starter-code-header";
      header.textContent = "🔒 Colab 儲存格已提供的前置程式（不需重複拖拉）";
      starterWrap.appendChild(header);

      const pre = document.createElement("pre");
      pre.className = "starter-code-pre";
      pre.textContent = question.starterCode.join("\n");
      starterWrap.appendChild(pre);
      workspaceEl.appendChild(starterWrap);
    }

    const rootZone = renderSlotList(blocks, "root", 0, "", question, blocks, readOnly, onChange, workspaceEl);
    rootZone.classList.add("workspace-root-list");
    workspaceEl.appendChild(rootZone);
  }

  function clearDropHighlights(rootEl) {
    rootEl.querySelectorAll(".drop-active").forEach((el) => el.classList.remove("drop-active"));
  }

  function handleDropAt(targetPath, targetIndex, question, rootBlocks, onChange) {
    if (!dragState) return;
    const targetList = resolveContainerList(rootBlocks, targetPath);
    if (!targetList) return;

    if (dragState.source === "palette") {
      const def = findDef(question, dragState.defType);
      if (!def) return;
      if (!def.reusable && countTypeInTree(rootBlocks, def.type) > 0) return;
      const newBlock = createBlockFromDef(def);
      const idx = targetIndex === -1 ? targetList.length : Math.min(targetIndex, targetList.length);
      targetList.splice(idx, 0, newBlock);
      dragState = null;
      onChange();
      return;
    }

    if (dragState.source === "workspace") {
      const loc = findLocation(rootBlocks, dragState.uid);
      if (!loc) return;
      if (targetPath !== "root") {
        const [containerUid] = targetPath.split(":");
        if (containsUid(loc.block, containerUid)) return;
      }

      const sameList = loc.list === targetList;
      let insertIdx = targetIndex === -1 ? targetList.length : targetIndex;
      loc.list.splice(loc.index, 1);
      if (sameList && loc.index < insertIdx) {
        insertIdx = Math.max(0, insertIdx - 1);
      }
      insertIdx = Math.min(insertIdx, targetList.length);
      targetList.splice(insertIdx, 0, loc.block);
      dragState = null;
      onChange();
    }
  }

  function attachDropHandlers(el, targetPath, targetIndex, question, rootBlocks, onChange, workspaceEl) {
    el.addEventListener("dragover", (e) => {
      if (!dragState) return;
      e.preventDefault();
      e.stopPropagation();
      e.dataTransfer.dropEffect = dragState.source === "palette" ? "copy" : "move";
      clearDropHighlights(workspaceEl);
      el.classList.add("drop-active");
    });
    el.addEventListener("dragleave", (e) => {
      e.stopPropagation();
      el.classList.remove("drop-active");
    });
    el.addEventListener("drop", (e) => {
      e.preventDefault();
      e.stopPropagation();
      clearDropHighlights(workspaceEl);
      handleDropAt(targetPath, targetIndex, question, rootBlocks, onChange);
    });
  }

  function renderSlotList(list, containerPath, depth, slotHint, question, rootBlocks, readOnly, onChange, workspaceEl) {
    const wrap = document.createElement("div");
    wrap.className = `block-slot-list depth-${depth}`;
    wrap.dataset.containerPath = containerPath;

    // 縮排層級標示（讓學生直覺看到真實 Python 4 格／8 格縮排歸屬）
    if (depth > 0 && slotHint) {
      const ruler = document.createElement("div");
      ruler.className = "indent-ruler-bar";
      ruler.innerHTML = `<span class="indent-spaces-chip">${"↹ ".repeat(depth)}縮排 ${depth * 4} 格</span><span>${slotHint}</span>`;
      wrap.appendChild(ruler);
    }

    if (!list || list.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-drop-zone";
      empty.textContent =
        containerPath === "root"
          ? "將左側積木拖曳到這裡（或點積木右上方的 + 按鈕加入）"
          : `將積木拖曳到此處（自動產生 ${depth * 4} 格縮排）`;
      if (!readOnly) {
        attachDropHandlers(empty, containerPath, 0, question, rootBlocks, onChange, workspaceEl);
      }
      wrap.appendChild(empty);
      return wrap;
    }

    list.forEach((blk, idx) => {
      const def = findDef(question, blk.type);
      if (!def) return;

      if (!readOnly) {
        const beforeZone = document.createElement("div");
        beforeZone.className = "insert-drop-line";
        attachDropHandlers(beforeZone, containerPath, idx, question, rootBlocks, onChange, workspaceEl);
        wrap.appendChild(beforeZone);
      }

      const card = document.createElement("div");
      card.className = `ws-block cat-${def.category}${def.kind ? " is-container" : ""}${depth > 0 ? " is-indented" : ""}`;
      card.dataset.uid = blk.uid;
      card.draggable = !readOnly;

      if (!readOnly) {
        card.addEventListener("dragstart", (e) => {
          e.stopPropagation();
          dragState = { source: "workspace", uid: blk.uid };
          e.dataTransfer.effectAllowed = "move";
          e.dataTransfer.setData("text/plain", blk.uid);
          setTimeout(() => card.classList.add("dragging"), 0);
        });
        card.addEventListener("dragend", (e) => {
          e.stopPropagation();
          card.classList.remove("dragging");
          dragState = null;
          clearDropHighlights(workspaceEl);
        });
      }

      const header = document.createElement("div");
      header.className = "ws-block-header";

      const dragGrip = document.createElement("span");
      dragGrip.className = "drag-grip";
      dragGrip.textContent = "⋮⋮";
      header.appendChild(dragGrip);

      const codeSpan = document.createElement("span");
      codeSpan.className = "block-code";
      codeSpan.appendChild(buildTemplateFragment(def, blk, onChange, readOnly));
      header.appendChild(codeSpan);

      // 操作按鈕（縮排 / 取消縮排 / 上移 / 下移 / 刪除）
      if (!readOnly) {
        const actions = document.createElement("div");
        actions.className = "ws-block-actions";
        ["mousedown", "pointerdown", "dragstart"].forEach((ev) => {
          actions.addEventListener(ev, (e) => e.stopPropagation());
        });

        // 檢查上方是否為容器積木（支援一鍵縮排 ⇥ 進入迴圈或選擇結構）
        const prevBlk = idx > 0 ? list[idx - 1] : null;
        const prevDef = prevBlk ? findDef(question, prevBlk.type) : null;
        const canIndent = !!(prevDef && (prevDef.kind === "container" || prevDef.kind === "if_else"));

        if (canIndent) {
          const indentBtn = document.createElement("button");
          indentBtn.type = "button";
          indentBtn.className = "ws-act-btn is-indent";
          indentBtn.title = "縮排：移入上方迴圈或選擇結構內";
          indentBtn.textContent = "⇥";
          indentBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            const moved = list.splice(idx, 1)[0];
            if (prevDef.kind === "if_else") {
              // 若 if 已有內容但 else 為空，優先進 else；否則進 if
              if (!prevBlk.children) prevBlk.children = [];
              if (!prevBlk.elseChildren) prevBlk.elseChildren = [];
              if (prevBlk.children.length > 0 && prevBlk.elseChildren.length === 0) {
                prevBlk.elseChildren.push(moved);
              } else {
                prevBlk.children.push(moved);
              }
            } else {
              if (!prevBlk.children) prevBlk.children = [];
              prevBlk.children.push(moved);
            }
            onChange();
          });
          actions.appendChild(indentBtn);
        }

        // 若目前在縮排內，提供一鍵取消縮排 ⇤（移出到外層）
        if (depth > 0) {
          const outdentBtn = document.createElement("button");
          outdentBtn.type = "button";
          outdentBtn.className = "ws-act-btn is-indent";
          outdentBtn.title = "取消縮排：移出到外層區塊";
          outdentBtn.textContent = "⇤";
          outdentBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            const loc = findLocation(rootBlocks, blk.uid);
            if (loc && loc.parentInfo) {
              const moved = loc.list.splice(loc.index, 1)[0];
              loc.parentInfo.list.splice(loc.parentInfo.index + 1, 0, moved);
              onChange();
            }
          });
          actions.appendChild(outdentBtn);
        }

        const upBtn = document.createElement("button");
        upBtn.type = "button";
        upBtn.className = "ws-act-btn";
        upBtn.title = "上移一格";
        upBtn.textContent = "↑";
        upBtn.disabled = idx === 0;
        upBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          if (idx > 0) {
            [list[idx - 1], list[idx]] = [list[idx], list[idx - 1]];
            onChange();
          }
        });
        actions.appendChild(upBtn);

        const downBtn = document.createElement("button");
        downBtn.type = "button";
        downBtn.className = "ws-act-btn";
        downBtn.title = "下移一格";
        downBtn.textContent = "↓";
        downBtn.disabled = idx === list.length - 1;
        downBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          if (idx < list.length - 1) {
            [list[idx + 1], list[idx]] = [list[idx], list[idx + 1]];
            onChange();
          }
        });
        actions.appendChild(downBtn);

        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "ws-act-btn is-del";
        delBtn.title = "移除此積木";
        delBtn.textContent = "✕";
        delBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          list.splice(idx, 1);
          onChange();
        });
        actions.appendChild(delBtn);

        header.appendChild(actions);
      }

      card.appendChild(header);

      // 容器型積木內部（產生真實向右縮排階梯與垂直縮排輔助線）
      if (def.kind === "container") {
        const bodyWrap = document.createElement("div");
        bodyWrap.className = "c-block-body indent-loop";
        bodyWrap.appendChild(
          renderSlotList(
            blk.children || (blk.children = []),
            `${blk.uid}:children`,
            depth + 1,
            `for ${blk.params?.var || "i"} 迴圈內部`,
            question,
            rootBlocks,
            readOnly,
            onChange,
            workspaceEl
          )
        );
        card.appendChild(bodyWrap);

        const footer = document.createElement("div");
        footer.className = "c-block-footer";
        footer.textContent = `↳ for ${blk.params?.var || "i"} 迴圈結束（縮排回復）`;
        card.appendChild(footer);
      } else if (def.kind === "if_else") {
        const thenWrap = document.createElement("div");
        thenWrap.className = "c-block-body indent-logic";
        thenWrap.appendChild(
          renderSlotList(
            blk.children || (blk.children = []),
            `${blk.uid}:children`,
            depth + 1,
            "if 條件成立時執行",
            question,
            rootBlocks,
            readOnly,
            onChange,
            workspaceEl
          )
        );
        card.appendChild(thenWrap);

        const elseBar = document.createElement("div");
        elseBar.className = "else-divider";
        elseBar.innerHTML = `<span class="block-code-text">else:</span>`;
        card.appendChild(elseBar);

        const elseWrap = document.createElement("div");
        elseWrap.className = "c-block-body indent-logic";
        elseWrap.appendChild(
          renderSlotList(
            blk.elseChildren || (blk.elseChildren = []),
            `${blk.uid}:elseChildren`,
            depth + 1,
            "else 條件不成立時執行",
            question,
            rootBlocks,
            readOnly,
            onChange,
            workspaceEl
          )
        );
        card.appendChild(elseWrap);

        const footer = document.createElement("div");
        footer.className = "c-block-footer";
        footer.textContent = "↳ if...else 選擇結構結束（縮排回復）";
        card.appendChild(footer);
      }

      wrap.appendChild(card);
    });

    if (!readOnly) {
      const endZone = document.createElement("div");
      endZone.className = "append-drop-zone";
      endZone.textContent = depth > 0 ? `+ 拖曳積木加入此縮排區（${depth * 4} 格縮排）` : "+ 拖曳積木加在最下方";
      attachDropHandlers(endZone, containerPath, -1, question, rootBlocks, onChange, workspaceEl);
      wrap.appendChild(endZone);
    }

    return wrap;
  }

  return {
    render,
    blocksToPython,
    blocksToColabHtml,
    createBlockFromDef,
  };
})();
