# Updates & Future Development

Questo file traccia i punti opzionali e le migliorie lasciate per sviluppo futuro durante l'implementazione delle varie fasi.

---

## Phase 4: Database Prodotti + RAG

**Data completamento backend**: 2024-11-24

### Completato
- [x] Product model in PostgreSQL
- [x] Dataset iniziale 50 prodotti (speakers, amplifiers, subwoofers, acoustic treatment)
- [x] Product ingestion pipeline (PostgreSQL + Qdrant)
- [x] Hybrid RAG search con filtri (price, category, rating, brand)
- [x] Product Researcher agent con 5 tools RAG reali
- [x] Budget filtering nella consultation

### Da completare (opzionale)

#### 1. Frontend Product Cards
**Priorità**: Media
**Descrizione**: Creare componenti React per visualizzare le raccomandazioni prodotti con immagini, specs e rating.

**File da creare**:
- `frontend/src/components/Recommendations/ProductCard.tsx`
- `frontend/src/components/Recommendations/ProductGrid.tsx`

**Funzionalità**:
- Card con immagine prodotto, nome, prezzo, rating
- Specs espandibili
- Link al produttore
- Filtri per categoria e budget

#### 2. Web Scraping Scripts
**Priorità**: Bassa
**Descrizione**: Script per aggiornare automaticamente il catalogo prodotti da fonti esterne.

**File da creare**:
- `backend/scraping/amazon_scraper.py` (usa Amazon Product Advertising API)
- `backend/scraping/manufacturer_scraper.py`

**Note**:
- Usare Amazon PA-API per rispettare ToS
- Schedulare con cron o Celery per aggiornamenti periodici
- Aggiungere deduplicazione e merge con prodotti esistenti

#### 3. Ingestion Automatica
**Priorità**: Bassa
**Descrizione**: Eseguire ingestion automaticamente all'avvio del server se Qdrant è vuoto.

**Implementazione suggerita**:
```python
# In main.py startup event
@app.on_event("startup")
async def startup_ingestion():
    if qdrant_collection_empty("products"):
        run_product_ingestion()
```

---

## Note Generali

### Comandi utili

```bash
# Ingestion manuale prodotti (richiede Qdrant + PostgreSQL running)
cd backend && python rag/product_ingestion.py

# Reset e re-ingestion
cd backend && python rag/product_ingestion.py --clear

# Test ricerca prodotti
cd backend && python rag/product_retrieval.py
```

### Dipendenze infrastrutturali

Per il funzionamento completo del RAG:
- **Qdrant**: `docker-compose up qdrant` (porta 6333)
- **PostgreSQL**: `docker-compose up postgres` (porta 5432)
- **OpenAI API Key**: nel file `.env`

---

*Ultimo aggiornamento: 2024-11-24*
