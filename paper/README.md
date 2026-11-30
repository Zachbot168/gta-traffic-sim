# Paper

`paper.pdf` is the write-up of the experiments in this repo: methods, statistics, limitations, and the parts that did not fit in the video.

It is a self-published technical report. It was not submitted to or reviewed by any conference. It is typeset with the NeurIPS 2024 style file (`neurips_2024.sty`, distributed by the NeurIPS organisers).

## Rebuild

```
npm run paper-data -- 10      # spawn counting and weather measurements -> data/
python3 paper/analysis.py     # statistics, tables, figures -> paper/results.txt, paper/tables, paper/figures
cd paper && pdflatex main && bibtex main && pdflatex main && pdflatex main
```

`analysis.py` needs numpy, pandas, scipy and matplotlib. Every number in the paper is printed in `results.txt`.
