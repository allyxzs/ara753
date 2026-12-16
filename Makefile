.PHONY: build test demo grafico serve assets check clean

build:
	./bin/ara753 --version

test:
	node --test tests/*.test.ts

demo:
	./bin/ara753 demo

grafico:
	./bin/ara753 grafico > assets/grafico.svg

serve:
	./bin/ara753 serve

assets:
	python3 tools/make_assets.py

check: test
	./bin/ara753 grafico > /tmp/ara753-grafico-check.svg
	diff assets/grafico.svg /tmp/ara753-grafico-check.svg
	./bin/ara753 demo > /dev/null
	./bin/ara753 derivar exemplo/logs-exemplo.log > /dev/null

clean:
	rm -rf node_modules dist
