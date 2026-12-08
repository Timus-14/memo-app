
"use strict";

let audioCtx = null;

function playSound(type) {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }

  const now = audioCtx.currentTime;

  if (type === "prompt") {
    // macOS "Glass" alert sound
    const harmonics = [
      { freq: 1174.66, gain: 0.18, decay: 0.45 },
      { freq: 2349.32, gain: 0.12, decay: 0.35 },
      { freq: 3520.00, gain: 0.06, decay: 0.25 },
      { freq: 4698.63, gain: 0.03, decay: 0.15 }
    ];

    harmonics.forEach(h => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(h.freq, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(h.gain, now + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + h.decay);

      osc.connect(gain);
      gain.connect(audioCtx.destination);

      osc.start(now);
      osc.stop(now + h.decay);
    });

  } else if (type === "delete") {
    // macOS "Trash" sound (paper crumple + bin thud)
    const bufferSize = audioCtx.sampleRate * 0.22;
    const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = audioCtx.createBufferSource();
    noise.buffer = noiseBuffer;

    const filter = audioCtx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1800, now);
    filter.Q.setValueAtTime(1.5, now);

    const noiseGain = audioCtx.createGain();
    noiseGain.gain.setValueAtTime(0.01, now);
    noiseGain.gain.linearRampToValueAtTime(0.25, now + 0.03);
    noiseGain.gain.linearRampToValueAtTime(0.05, now + 0.08);
    noiseGain.gain.linearRampToValueAtTime(0.22, now + 0.13);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(audioCtx.destination);

    noise.start(now);
    noise.stop(now + 0.22);

    const thudOsc = audioCtx.createOscillator();
    const thudGain = audioCtx.createGain();

    thudOsc.type = "sine";
    thudOsc.frequency.setValueAtTime(140, now + 0.12);
    thudOsc.frequency.exponentialRampToValueAtTime(55, now + 0.28);

    thudGain.gain.setValueAtTime(0.001, now + 0.12);
    thudGain.gain.linearRampToValueAtTime(0.22, now + 0.14);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    thudOsc.connect(thudGain);
    thudGain.connect(audioCtx.destination);

    thudOsc.start(now + 0.12);
    thudOsc.stop(now + 0.28);
  }
}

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
  },
  false
);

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
          allowOutsideClick: false
        });
        return;
      } else {
        let w_msg = "LocalStorageに\n「" + key + " " + value + "」\nを保存（save）しますか？";

        Swal.fire({
          title: "Memo app",
          html: w_msg,
          type: "question",
          showCancelButton: true
        }).then(function (result) {
          if (result.value === true) {
            localStorage.setItem(key, value);
            viewStorage();

            let w_msg = "LocalStorageに " + key + " " + value + " を保存しました。";

            Swal.fire({
              title: "Meno app",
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
          showCancelButton: true
        }).then(function (result) {
          if (result.value) {
            for (let i = 0; i < chkbox1.length; i++) {
              if (chkbox1[i].checked) {
                localStorage.removeItem(table1.rows[i + 1].cells[1].firstChild.data);
              }
            }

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

  // version-up5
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
        showCancelButton: true
      }).then(function (result) {
        if (result.value === true) {
          localStorage.clear();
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
      selectCheckBox("select");
    },
    false
  );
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
        allowOutsideClick: false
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
        allowOutsideClick: false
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

    // Aの回答
    let td4 = document.createElement("td");

    list.appendChild(tr);

    tr.appendChild(td1);
    tr.appendChild(td2);
    tr.appendChild(td3);

    // Bの回答
    tr.appendChild(td4);

    td1.innerHTML = "<input name='chkbox1' type='checkbox'>";
    td2.textContent = w_key;
    td3.textContent = localStorage.getItem(w_key);

    // Cの回答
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
        showCancelButton: true
      }).then(result => {

        if (result.value === true) {

          localStorage.removeItem(key);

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


