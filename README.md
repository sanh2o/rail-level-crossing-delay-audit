# Railway Level-Crossing Gate-Down Tax & ROB Payback

Interactive D/D/1 shockwave queue and Road Over Bridge (ROB) payback simulator anchored to **`MargaGrid` Gate G5 multimodal rail spines** (India, Chicago, Toronto, Vancouver, NYC, London, Singapore).

**Live app:** https://sanh2o.github.io/rail-level-crossing-delay-audit/

## Run Locally
```bash
python3 scripts/build_data.py
node --test tests/model.test.mjs
node scripts/results.mjs
python3 scripts/qa_domain.py
```

## License
MIT (see `LICENSE`).
