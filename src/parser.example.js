import * as P from './parser.js';

const log = console.log.bind(null, '[example]');
const dir = data => {
  log();
  console.dir(data, {depth: null});
};

{
  const test = '## Group Theory';

  const pMarker = P.lit('##');
  const pSpace = P.lit(' ');
  const pBody = (P.regex('.*'));
  const parser = P.seq(pMarker, pSpace, pBody);
  const result = P.parse(parser, test);
  dir(P.extract(P.map(x => x[1].value)(result)));
}

{
  const test = 'the quick **brown fox** jump over the lazy dog';

  const pBoldMark = P.lit('**');
  const pChar = P.regex('[ a-zA-Z]');
  const pString =
    P.many(
      P.seq(
        P.not$(pBoldMark),
        pChar,
     ),
     23,
    );
  const pBold = P.seq(P.lit('**'), P.many(pChar), P.lit('**'));
  const parser = P.seq(pString, pBold, pString);
  //dir(P.parse(parser, test));
}
