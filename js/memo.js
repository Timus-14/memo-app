"use strict";

window.addEventListener(
  "DOMContentLoaded",
  function () {
    if (typeof localStorage === "undefined") {
      window.alert("このブラウザにはLocal Storage機能が実装されていません");
      return;
    }

    viewStorage();
    saveLocalStorage();
    delLocalStorage();
    selectTable();
    allClearLocalStorage();
    trashEventDelegation(); // version-up5 add
    checkboxSoundDelegation(); // sound on checkbox selection
  },
  false
);

// Sound Effects using Web Audio API
function playSound(type) {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;

  const ctx = new AudioContext();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.connect(gain);
  gain.connect(ctx.destination);

  const now = ctx.currentTime;

  if (type === "prompt") {
    // Soft two-tone pop when a dialog appears
    osc.type = "sine";
    osc.frequency.setValueAtTime(523.25, now); // C5
    osc.frequency.setValueAtTime(659.25, now + 0.08); // E5
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
    osc.start(now);
    osc.stop(now + 0.2);
  } else if (type === "select") {
    // Crisp high blip when selecting an option/checkbox
    osc.type = "triangle";
    osc.frequency.setValueAtTime(880, now); // A5
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
    osc.start(now);
    osc.stop(now + 0.1);
  } else if (type === "delete") {
    // Descending tone when deleting
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.25);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);
    osc.start(now);
    osc.stop(now + 0.25);
  }
}

function saveLocalStorage() {
  const save = document.getElementById("save");

  save.addEventListener(
    "click",
    function (e) {
      e.preventDefault();

      const key = document.getElementById("textKey").value;
      const value = document.getElementById("textMemo").value;

      if (key === "" || value === "") {
        Swal.fire({
          title: "Memo app",
          html: "Key. Memoはいずれも必須です。",
          type: "error",
          allowOutsideClick: false,
          onOpen: () => playSound("prompt")
        });
        return;
      } else {
        let w_msg = "LocalStorageに\n「" + key + " " + value + "」\nを保存（save）しますか？";

        Swal.fire({
          title: "Memo app",
          html: w_msg,
          type: "question",
          showCancelButton: true,
          onOpen: () => playSound("prompt")
        }).then(function (result) {
          if (result.value === true) {
            localStorage.setItem(key, value);
            viewStorage();

            let w_msg = "LocalStorageに " + key + " " + value + " を保存しました。";

            Swal.fire({
              title: "Memo app",
              html: w_msg,
              type: "success",
              allowOutsideClick: false,
              onOpen: () => playSound("prompt")
            });

            document.getElementById("textKey").value = "";
            document.getElementById("textMemo").value = "";
          }
        });
      }
    },
    false
  );
}

function delLocalStorage() {
  const del = document.getElementById("del");

  del.addEventListener(
    "click",
    function (e) {
      e.preventDefault();

      const chkbox1 = document.getElementsByName("chkbox1");
      const table1 = document.getElementById("table1");

      let w_cnt = 0;
      w_cnt = selectCheckBox("del");

      if (w_cnt >= 1) {
        let w_msg = "LocalStorageから選択されている" + w_cnt + "件を削除(delete) しますか?";

        Swal.fire({
          title: "Memo app",
          html: w_msg,
          type: "question",
          showCancelButton: true,
          onOpen: () => playSound("prompt")
        }).then(function (result) {
          if (result.value) {
            for (let i = 0; i < chkbox1.length; i++) {
              if (chkbox1[i].checked) {
                localStorage.removeItem(table1.rows[i + 1].cells[1].firstChild.data);
              }
            }

            playSound("delete");
            viewStorage();

            let w_msg = "LocalStorageから" + w_cnt + "件を削除 (delete) しました。";

            Swal.fire({
              title: "Memo app",
              html: w_msg,
              type: "success",
              allowOutsideClick: false
            });

            document.getElementById("textKey").value = "";
            document.getElementById("textMemo").value = "";
          }
        });
      }
    },
    false
  );
}

// 4.localStorageからすべて削除（さくじょ）
function allClearLocalStorage() {
  const allClear = document.getElementById("allClear");

  allClear.addEventListener(
    "click",
    function (e) {
      e.preventDefault();

      let w_msg =
        "LocalStorageのデータをすべて削除 (all clear) します。\nよろしいですか?";

      Swal.fire({
        title: "Memo app",
        html: w_msg,
        type: "question",
        showCancelButton: true,
        onOpen: () => playSound("prompt")
      }).then(function (result) {
        if (result.value === true) {
          localStorage.clear();
          playSound("delete");
          viewStorage();

          let w_msg = "LocalStorageのデータをすべて削除 (all clear) しました。";

          Swal.fire({
            title: "Memo app",
            html: w_msg,
            type: "success",
            allowOutsideClick: false
          });

          document.getElementById("textKey").value = "";
          document.getElementById("textMemo").value = "";
        }
      });
    },
    false
  );
}

// データの選択
function selectTable() {
  const select = document.getElementById("select");

  select.addEventListener(
    "click",
    function (e) {
      e.preventDefault();
      if (selectCheckBox("select") === 1) {
        playSound("select");
      }
    },
    false
  );
}

// Play sound when a checkbox in the table is checked
function checkboxSoundDelegation() {
  const table1 = document.getElementById("table1");

  table1.addEventListener("change", (e) => {
    if (e.target.name === "chkbox1" && e.target.checked) {
      playSound("select");
    }
  });
}

// テーブルからデータ選択（せんたく）
function selectCheckBox(mode) {
  let w_cnt = 0;

  const chkbox1 = document.getElementsByName("chkbox1");

  let w_textKey = "";
  let w_textMemo = "";

  for (let i = 0; i < chkbox1.length; i++) {
    if (chkbox1[i].checked) {
      if (w_cnt === 0) {
        w_textKey = chkbox1[i].parentNode.parentNode.cells[1].textContent;
        w_textMemo = chkbox1[i].parentNode.parentNode.cells[2].textContent;
      }

      w_cnt++;
    }
  }

  document.getElementById("textKey").value = w_textKey;
  document.getElementById("textMemo").value = w_textMemo;

  if (mode === "select") {
    if (w_cnt === 1) {
      return w_cnt;
    } else {
      Swal.fire({
        title: "Memo app",
        html: "1つ選択 (select) してください。",
        type: "error",
        allowOutsideClick: false,
        onOpen: () => playSound("prompt")
      });
    }
  }

  if (mode === "del") {
    if (w_cnt >= 1) {
      return w_cnt;
    } else {
      Swal.fire({
        title: "Memo app",
        html: "1つ以上選択 (select) してください。",
        type: "error",
        allowOutsideClick: false,
        onOpen: () => playSound("prompt")
      });
    }
  }
}

function viewStorage() {
  const list = document.getElementById("list");

  while (list.rows[0]) {
    list.deleteRow(0);
  }

  for (let i = 0; i < localStorage.length; i++) {
    let w_key = localStorage.key(i);

    let tr = document.createElement("tr");
    let td1 = document.createElement("td");
    let td2 = document.createElement("td");
    let td3 = document.createElement("td");
    let td4 = document.createElement("td");

    list.appendChild(tr);

    tr.appendChild(td1);
    tr.appendChild(td2);
    tr.appendChild(td3);
    tr.appendChild(td4);

    td1.innerHTML = "<input name='chkbox1' type='checkbox'>";
    td2.textContent = w_key;
    td3.textContent = localStorage.getItem(w_key);
    td4.innerHTML = "<img src='img/trash_icon.png' class='trash'>";
  }

  // jQueryのplugin tablesorterを使ってテーブルのソート
  $("#table1").tablesorter({
    sortList: [[1, 0]]
  });

  $("#table1").trigger("update");
}

// version-up5 add-str
// Event Delegation（イベントの委任）
function trashEventDelegation() {
  const table1 = document.getElementById("table1");

  table1.addEventListener("click", (e) => {
    if (e.target.classList.contains("trash") === true) {
      let index = e.target.parentNode.parentNode.rowIndex;

      const key = table1.rows[index].cells[1].firstChild.data;
      const value = table1.rows[index].cells[2].firstChild.data;

      let w_delete = `LocalStorageから\n「${key} ${value}」\nを削除しますか？`;

      Swal.fire({
        title: "Memo app",
        html: w_delete,
        type: "question",
        showCancelButton: true,
        onOpen: () => playSound("prompt")
      }).then((result) => {
        if (result.value === true) {
          localStorage.removeItem(key);
          playSound("delete");
          viewStorage();

          let w_msg = `LocalStorageから${key} ${value}を削除(delete)しました！`;

          Swal.fire({
            title: "Memo app",
            html: w_msg,
            type: "success",
            allowOutsideClick: false
          });

          document.getElementById("textKey").value = "";
          document.getElementById("textMemo").value = "";
        }
      });
    }
  });
}
// version-up5 add-end