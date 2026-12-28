# hidy 與 APIverse 圖資服務手冊

2026-12-28 以本機 ogcquery 查詢下列 25 個服務網址，均取得 HTTP 200 與非空的圖層清單。部分網址共用資料，圖層數會隨上游更新。這份紀錄涵蓋 GetCapabilities 與 JSON 解析，尚未逐層驗證前端顯示、投影、跨域存取及圖磚下載。

## 加入自訂圖層

1. 從下表選擇一列，依「類型」選 WMS 或 WMTS。可先用 GEBCO 看海底地形，或用臺大校園 WMS 看建築物。
2. 複製完整服務網址，保留大小寫。首次查詢可將圖層篩選留空，取得清單後再選圖層。若要查校園建物，可輸入 `gis:building_incamp`。
3. 查得到圖層但畫面空白時，先把地圖移到資料涵蓋範圍，再確認支援的座標系統、縮放層級和日期。引用或再發布前請查閱各資料提供者的使用條件。

可自行輸入表外的公開圖資服務。HTTP 限 80、HTTPS 限 443，轉址也適用。在臺大 `140.112.0.0/16` 網段請使用下表的 ODB 主機名或校園 WMS 指定網址，直接填 IP 不會通過。

## 臺灣與 ODB

| 內容 | 類型 | 圖層數 | 服務網址 |
|---|---|---:|---|
| ODB 海洋熱浪 | WMS | 2 | `https://ecodata.odb.ntu.edu.tw/geoserver/marineheatwave/wms` |
| ODB WOA23（ecodata） | WMS | 10 | `https://ecodata.odb.ntu.edu.tw/geoserver/woa23/wms` |
| ODB WOA23（seaimage） | WMS | 12 | `https://seaimage.oc.ntu.edu.tw/geoserver/woa23/wms` |
| ODB GeoServer | WMS | 29 | `https://ecodata.odb.ntu.edu.tw/geoserver/ows` |
| ODB GeoWebCache | WMTS | 30 | `https://ecodata.odb.ntu.edu.tw/geoserver/gwc/service/wmts` |
| [臺大校園公開地圖](https://map.ntu.edu.tw/ntuga/login.htm) | WMS | 7 | `https://map.ntu.edu.tw/geoNtuPublic/wms` |
| [國土測繪中心](https://maps.nlsc.gov.tw/S09SOA/pro/Wms_ajax_main.jsp) | WMS | 67 | `https://wms.nlsc.gov.tw/wms` |
| [國土測繪中心](https://maps.nlsc.gov.tw/S09SOA/pro/Wmts_ajax_main.jsp) | WMTS | 225 | `https://wmts.nlsc.gov.tw/wmts` |
| 國土測繪中心舊址，會轉到上一列 | WMTS | 225 | `https://maps.nlsc.gov.tw/S_Maps/wmts` |
| [中研院新竹百年歷史地圖](https://gis.sinica.edu.tw/hsinchu/) | WMTS | 40 | `https://gis.sinica.edu.tw/hsinchu/wmts` |

## 海洋、海域與地形

| 內容 | 類型 | 圖層數 | 服務網址 |
|---|---|---:|---|
| [GEBCO 全球海底地形](https://www.gebco.net/data-products/gebco-web-services/web-map-service) | WMS | 7 | `https://wms.gebco.net/mapserv` |
| [EMODnet 海底地形](https://emodnet.ec.europa.eu/en/emodnet-web-service-documentation) | WMS | 16 | `https://ows.emodnet-bathymetry.eu/wms` |
| [EMODnet 海洋生物](https://emodnet.ec.europa.eu/en/emodnet-web-service-documentation) | WMTS | 33 | `https://ows.emodnet.eu/geoserver/biology/gwc/service/wmts` |
| [Marine Regions 海域界線](https://www.marineregions.org/webservices.php) | WMS | 54 | `https://geo.vliz.be/geoserver/MarineRegions/wms` |
| NOAA CoastWatch ETOPO | WMS | 7 | `https://coastwatch.pfeg.noaa.gov/erddap/wms/etopo360/request` |
| NOAA NCEI OISST 海表溫度 | WMS | 4 | `https://www.ncei.noaa.gov/thredds/wms/ncFC/fc-oisst-daily-avhrr-amsr-dly/OISST_Daily_AVHRR_AMSR_Feature_Collection_best.ncd` |
| Copernicus Marine 海溫 | WMTS | 1 | `https://wmts.marine.copernicus.eu/teroWmts/GLOBAL_ANALYSISFORECAST_PHY_001_024/cmems_mod_glo_phy-thetao_anfc_0.083deg_PT6H-i_202406` |
| Copernicus Marine 海洋物理 | WMTS | 6 | `https://wmts.marine.copernicus.eu/teroWmts/GLOBAL_ANALYSISFORECAST_PHY_001_024/cmems_mod_glo_phy_anfc_0.083deg_PT1H-m_202406` |

### Copernicus Marine 如何選擇資料集

1. 從 [Marine Data Store](https://data.marine.copernicus.eu/products) 選產品，再選需要的資料集。依照[官方 WMTS 使用說明](https://help.marine.copernicus.eu/en/articles/6478168-how-to-use-the-copernicus-marine-web-map-tile-service-wmts)取得完整的產品 ID 和含版本的資料集 ID。
2. 將兩個 ID 依序放進 `https://wmts.marine.copernicus.eu/teroWmts/{產品ID}/{資料集ID}`。在 hidy 或 APIverse 選 WMTS，先不填圖層篩選。上表海洋物理這一列可直接複製使用。
3. 從回傳的 `layers` 選變數，例如海溫 `thetao` 或鹽度 `so`。使用 ogcquery 可以填 `layer=*thetao`。若資料集改版，回官方目錄確認 ID，勿只替換日期。

本次 `/teroWmts` 根目錄傳輸 3,969,114 bytes，解壓後達 85,623,274 bytes（81.66 MiB），包含 13,422 個圖層。這份 XML 比 8 MiB 上限多 73.66 MiB，也超過 XML 預掃限制。圖層篩選在下載和解析之後才執行，無法縮小根目錄的下載量。指定上表的海洋物理資料集只需約 43 KB。

以下範例可用來複驗產品、資料集與圖層篩選。

```sh
curl --get 'https://api.odb.ntu.edu.tw/ogcquery/capability' \
  --data-urlencode 'url=https://wmts.marine.copernicus.eu/teroWmts/GLOBAL_ANALYSISFORECAST_PHY_001_024/cmems_mod_glo_phy_anfc_0.083deg_PT1H-m_202406' \
  --data-urlencode 'type=WMTS' \
  --data-urlencode 'layer=*thetao'
```

## 氣象、衛星、底圖與野火

| 內容 | 類型 | 圖層數 | 服務網址 |
|---|---|---:|---|
| [UCAR Unidata GFS 全球 0.5° 預報](https://thredds.ucar.edu/thredds/catalog/grib/NCEP/GFS/Global_0p5deg/catalog.html?dataset=grib/NCEP/GFS/Global_0p5deg/Best) | WMS | 197 | `https://thredds.ucar.edu/thredds/wms/grib/NCEP/GFS/Global_0p5deg/Best` |
| NASA GIBS 全球衛星影像 | WMS | 1,330 | `https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi` |
| NASA GIBS 全球衛星影像 | WMTS | 1,337 | `https://gibs.earthdata.nasa.gov/wmts/epsg4326/best/wmts.cgi` |
| Esri World Imagery | WMTS | 1 | `https://server.arcgisonline.com/arcgis/rest/services/World_Imagery/MapServer/WMTS` |
| [Digital Earth Australia](https://ows.dea.ga.gov.au/) | WMS | 12 | `https://ows.dea.ga.gov.au/wms` |
| [SDSC WIFIRE 加州野地與都市交界等](https://wifire-data.sdsc.edu/dataset/oper-wildland-urban-interface-wui) | WMS | 33 | `https://sparcal.sdsc.edu/geoserver/oper/wms` |
| [SDSC WIFIRE 加州防火分區等](https://wifire-data.sdsc.edu/dataset/fdh-ca-wildfire-and-forest-resilence--task-force-regions-boundaries) | WMS | 10 | `https://sparcal.sdsc.edu/geoserver/boundary/wms` |

WIFIRE 兩個服務可分別試選 `MSB_WUI_CA_100m` 及 `wftf_regions_final_updated_july_2025`。它們是 WIFIRE 資料目錄公開的兩組圖資，不能據此推定舊版 Firemap 的所有圖層都已移轉。

## 舊網址與複測注意事項

下表記錄同日從本機觀察到的結果。連線或 DNS 失敗可能是暫時現象。要驗證新版本，先用上面的成功案例，再檢查舊設定是否需要更新。

| 舊服務或範例 | 當次觀察與後續建議 |
|---|---|
| UCAR `motherlode.ucar.edu:8080` | [Unidata 已公告遷移](https://www.unidata.ucar.edu/blogs/news/entry/reminder_unidata_s_motherlode_server)，改用上表 `thredds.ucar.edu` 的 HTTPS 服務。 |
| SDSC `firemap.sdsc.edu:8443` | 直接連線未成功，請依圖資主題查 WIFIRE 官方目錄。 |
| NASA `neo.gsfc.nasa.gov/wms/wms` | 轉到 NASA 網站後沒有預期的圖層結構。衛星影像可先查 GIBS。 |
| NOAA `idpgis.ncep.noaa.gov` 與 `nowcoast.noaa.gov` | 前者 DNS 解析失敗，後者的 `ndfd_wind` 範例收到上游錯誤。 |
| `nrt.cmems-du.eu` 及舊版海溫資料集 `202211` | 舊 THREDDS 連線失敗，舊版海溫資料集收到上游錯誤。請參閱 [Copernicus 遷移說明](https://help.marine.copernicus.eu/en/articles/8612591-switching-from-old-to-new-services)。 |

## API 查詢範例

以下指令取得 GEBCO 的圖層清單與服務資訊。換站時一起修改 `url` 和 `type`。服務網址不必另加 GetCapabilities 查詢參數。

```sh
curl --get 'https://api.odb.ntu.edu.tw/ogcquery/capability' \
  --data-urlencode 'url=https://wms.gebco.net/mapserv' \
  --data-urlencode 'type=WMS'
```

成功時 `layers` 列出圖層識別碼，`service` 與 `capability` 提供服務及圖層資訊。若回傳 502，請核對服務網址、類型及資料集版本。上游離線、文件過大及目標受限都可能回傳相同訊息。
