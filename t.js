function addTwo() {var n = 0;return function () { return n += 2; };}
var f = addTwo(); f(); f(); console.log(n);