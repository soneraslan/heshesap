# HES Ekipman Tasarım Platformu v2.0

Hidroelektrik santral ekipmanlarının modüler mühendislik hesap sistemi.

## Yenilikler (v2.0)
- 3 yeni modül: Su Alma Yapısı, Salyangoz, Santral Binası & Vinç
- Kaynak: Hidayet Başeşme, "HES Tesisleri" (2003) formülleri eklendi
- Network Error hatası giderildi (api.js düzeltildi)
- CORS tam uyumlu hale getirildi
- BASLAT.bat akıllı — kurulu ise npm install atlar

## Kurulum & Başlatma

### Tek adımda başlatma (Windows):
```
BASLAT.bat   ← çift tıklayın
```
- İlk açılışta bağımlılıkları kurar (1 kez, ~5 dk)
- Sonraki açılışlarda direkt başlar (kurulu ise atlar)
- Tarayıcı otomatik açılır: http://localhost:3000

### Kapatma:
```
DURDUR.bat
```

## Manuel Kurulum (isteğe bağlı)
```bash
cd backend  && npm install
cd frontend && npm install
```

## Modüller

| Modül              | Kaynak                  | Standart     |
|--------------------|-------------------------|--------------|
| Su Alma Yapısı     | Başeşme (2003) s.155    | Kirschmer    |
| Türbin             | Logan & Roy (2003) Ch.15| IEC 60193    |
| Salyangoz          | Başeşme (2003) s.302    | Eşitlik 94-98|
| Emme Borusu        | Ch.15 + Başeşme s.309   | Murty        |
| Senkron Generatör  | Boldea (2016) Ch.7      | IEC 60034    |
| İkaz Sistemi       | IEEE 421.5              | IEEE 421.5   |
| Güç Trafosu        | IEC 60076               | IEC 60076    |
| İzolasyon Koor.    | IEC 60071               | IEC 60071    |
| Yardımcı Servis    | IEC 60364               | IEC 60364    |
| Hız Regülatörü     | IEC 61362               | IEC 61362    |
| Santral Binası     | Başeşme (2003) s.133    | DIN Kren     |

## API Uç Noktaları
```
POST /api/turbine/calculate
POST /api/generator/calculate
POST /api/excitation/calculate
POST /api/transformer/calculate
POST /api/insulation/calculate
POST /api/auxiliary/calculate
POST /api/governor/calculate
POST /api/drafttube/calculate
POST /api/spiralcase/calculate   ← YENİ
POST /api/powerhouse/calculate   ← YENİ
POST /api/intake/calculate       ← YENİ
GET  /api/health
```
