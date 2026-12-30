# Procedural Face Lab

**[開啟人像實驗室](https://ammosu.github.io/procedural-face-lab/)** · [線上觀看潑水比較](https://ammosu.github.io/procedural-face-lab/#film) · [互動相簿](https://ammosu.github.io/procedural-face-lab/comparison/Gallery.html)

[無名氏（男性版）](https://ammosu.github.io/procedural-face-lab/opus/) · [無名女子（女性版）](https://ammosu.github.io/procedural-face-lab/female/) · [百面男性版](https://ammosu.github.io/procedural-face-lab/crowd/CrowdLab.html) · [百面女性版](https://ammosu.github.io/procedural-face-lab/crowd/women/CrowdLab.html)

男女版可調整 16 項嘴型參數。《百面》男女各 100 位，每次顯示 20 人。兩版分開載入，可在左上角切換。點選角色後按右下角「下載 GLB」，即可取得內嵌貼圖的靜態半身模型。

最初的兩個 WebGL 人像，挑戰同一個[互動人臉題目](https://x.com/ediz_mercan/status/2137246287665782863)。在瀏覽器中即可轉動頭部、改變年齡、拉動臉頰，或潑水觀察反應。

[下載完整 ZIP](https://github.com/ammosu/procedural-face-lab/archive/refs/heads/main.zip) · [比較報告](comparison/Report.md) · [測試條件](comparison/protocol.md)

![左側 Claude，右側 Codex，51 歲正面潑水瞬間](videos/preview.jpg)

## 直接看影片

[並排 MP4](https://raw.githubusercontent.com/ammosu/procedural-face-lab/main/videos/side-by-side.mp4) · [Claude 單獨版](https://raw.githubusercontent.com/ammosu/procedural-face-lab/main/videos/opus.mp4) · [Codex 單獨版](https://raw.githubusercontent.com/ammosu/procedural-face-lab/main/videos/forma.mp4)

三支影片皆為 13.5 秒無聲錄影，先正常播放 7.5 秒，再以半速回看潑水前後。左右取相同的 51 歲、正面視角、左上前方白光與黑色背景。以每秒 60 格模擬，輸出每秒 30 格，按兩邊首次出現濕潤的時間對齊至 1.5 秒。Claude 有舉杯動作，Codex 直接出現水滴。保留兩邊原有的轉頭、眨眼和水滴反應。主光方向與取景一致，渲染器的光影、材質和曝光曲線仍有差異。

## 自己試玩

解壓縮後以支援 WebGL 2 的 Chrome 或 Edge 開啟下列檔案。GitHub 的程式碼預覽不會執行互動頁面。

| 作品 | 離線檔案 | 潑水方式 |
| --- | --- | --- |
| A · Claude Opus 5.6《無名氏》 | [opus/index.html](opus/index.html) | 右側水杯工具，點臉 |
| B · Codex《Forma II》 | [forma/Forma.html](forma/Forma.html) | 按「潑水」 |
| Claude Opus 5.6《無名女子》 | [female/index.html](female/index.html) | 水杯工具，點臉 |
| Claude Opus 5.6《百面》 | [crowd/CrowdLab.html](crowd/CrowdLab.html) | 尋人挑戰，無潑水 |

[離線對照相簿](comparison/Gallery.html)有 5 個年齡、3 個角度、2 種光向共 30 組。可隱藏作者、左右互換及同步放大。靜態評估由參與製作的一方判讀，未經獨立盲評。潑水影片另供觀察，不計入靜態評分。


## 重現實驗

相簿、影片與評分保留初版畫面。若要重現原始比較，請使用[當時的版本](https://github.com/ammosu/procedural-face-lab/tree/9ba20a880d66a74d49b1ad8faa4d50559320af24)。

兩件作品的建置方式見 [Claude](opus/README.md) 和 [Codex](forma/README.md)。下列指令在儲存庫根目錄執行，需 Node.js、Chrome。錄影另需 Python 3、支援 drawtext 和 libx264 的 FFmpeg。encode.py 使用 Windows Segoe UI 字型，其他平台請先換成當地字型路徑。

```sh
npm ci --prefix forma
node shoot.cjs forma opus
node panels.cjs
node verify.cjs
node splash.cjs opus forma
python encode.py
```

靜態圖及 Gallery.html 會寫到根目錄，影片會更新 videos/。原始逐格圖需數 GB 空間。若要估算正面瞳距，安裝 numpy、opencv-python 後執行 `python check.py frames`。公開版本未附原作者的參考影片及私人工作紀錄。
