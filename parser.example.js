import * as P from './parser.js';

const log = console.log.bind(null, '[example]');

{
  const test = '## Group Theory';

  const pMarker = P.lit('##');
  const pSpace = P.lit(' ');
  const pBody = (P.regex('.*'));
  const parser = P.seq(pMarker, pSpace, pBody);
  log(P.parse(parser, test));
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
  log(P.parse(parser, test));
}
