// All persisted point values are thousandths of one point.
window.FragmentPoints = (() => {
  'use strict';
  const unit=1000, maxPiece=80000, jitter=3000;
  const legacyBands=[[1,5],[6,10],[11,15],[16,20],[21,25],[26,30],[31,35],[36,40],[42,48]];
  const dropBands=[[1,7],[5,12],[10,20],[15,24],[20,28],[25,33],[30,38],[35,44],[42,49],[44,52]];
  const ceilings=[10,20,30,40,50,60,70,80,99];
  const anchors=[[0,1],[5,2],[15,5],[25,9],[35,13],[45,17],[55,22],[65,28],[75,36],[90,44],[100,52],[110,58]];
  const UINT=4294967296;
  const display=value=>Math.floor(value/unit);
  const rank=value=>{
    const index=ceilings.findIndex(limit=>display(value)<=limit);
    return index<0 ? 9 : index;
  };
  function hash(parts) {
    let state=2166136261;
    for(const ch of JSON.stringify(parts))state=Math.imul(state^ch.charCodeAt(0),16777619);
    return state>>>0;
  }
  function random(seed) {
    let state=seed>>>0;
    return ()=>{
      state=(state+0x6d2b79f5)>>>0;
      let mixed=Math.imul(state^(state>>>15),state|1);
      mixed^=mixed+Math.imul(mixed^(mixed>>>7),mixed|61);
      return ((mixed^(mixed>>>14))>>>0)/UINT;
    };
  }
  const seedFor=(id,origin)=>id.toString(16).padStart(14,'0')+hash(origin).toString(16).padStart(8,'0');
  const draw=(min,max,roll)=>min+Math.floor(roll()*(max-min+1));
  function quality(seed,band) {
    return draw(band[0]*unit,band[1]*unit,random(hash(['quality',seed])));
  }
  function dropBand(grade,upper) {
    const [min,max]=dropBands[grade];
    return [upper ? min+Math.ceil((max-min)*.55) : min,max];
  }
  const legacyBand=grade=>legacyBands[grade].slice();
  const adjustment=tuning=>[[0,0],[2,2],[5,5],[7,7],[10,15],Retune.config.tune][Number(tuning?.at(-1)) || 0];
  function estimate(a,b,tuning) {
    const base=a.points+b.points, [min,max]=adjustment(tuning);
    return {base,min:Math.max(0,base+min*unit-jitter),max:base+max*unit+jitter};
  }
  function combine(a,b,tuning) {
    const ordered=[a,b].sort((x,y)=>y.points-x.points || x.id-y.id);
    const seeds=ordered.map(row=>row.seed).sort();
    const roll=random(hash(['tuning',seeds,tuning]));
    const [min,max]=adjustment(tuning);
    const bonus=draw(min*unit,max*unit,roll), spread=draw(-jitter,jitter,roll);
    const points=Math.max(0,a.points+b.points+bonus+spread);
    return {ordered,points,rank:rank(points),bonus,spread,seed:hash(['map',seeds,tuning])};
  }
  function strength(value) {
    const points=Math.min(110,value/unit);
    const index=anchors.findIndex(([x])=>x>=points);
    if(index===0)return {level:1,scale:1,bossScale:1.18,hpScale:1.35,points};
    const [left,from]=anchors[index-1], [right,to]=anchors[index];
    return {level:from+(to-from)*(points-left)/(right-left),scale:1+points*.0022,
      bossScale:1.18+points*.0025,hpScale:1.35+points*.011,points};
  }
  function weights(rank) {
    if(rank===9)return {6:15,7:55,8:30};
    const result={[rank]:70};
    if(rank>0)result[rank-1]=25;
    if(rank<8)result[rank+1]=5;
    return result;
  }
  const validPiece=row=>Boolean(row && Number.isSafeInteger(row.id) && row.id>0 &&
    typeof row.seed==='string' && /^[0-9a-f]{22}$/.test(row.seed) &&
    row.seed.startsWith(row.id.toString(16).padStart(14,'0')) &&
    Number.isSafeInteger(row.points) && row.points>=0 && row.points<=maxPiece &&
    Number.isInteger(row.rank) && row.rank>=0 && row.rank<=8);
  return Object.freeze({unit,maxPiece,jitter,display,rank,hash,random,seedFor,quality,legacyBand,dropBand,adjustment,estimate,combine,strength,weights,validPiece});
})();

// The phase is presentation only. It never changes the chart rank or reward tier.
window.ChartStar=(()=>{
 const images={"split_16": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAABoklEQVR4Aa3BMWgTYRiA4fe/a8EKsSGcdbhSD4WTQxKT4dYcGQSXBl2cKkqdRQveflkCksnNqWQSithChq4xBV1CCTaWSoO0FK/TgURQQUk/e5LhKEkc9Hn4VzoTSFiV4P6FoPLiY4UxNCaZuwvhIZPojCFhVdA0OGqSl3Sw1o0qjKAxTioLB6tgWtxemmEcjRGKGVuIGS6x6NMvZLMgjKA4JWFVSGVhxiHWv7lIeWdAq/sA3r8C0wLDxcvWaS3PwsodiNqoGxtKMSSbBcG0wHCJedk6jZxOeWdAq3kdr7RLI6eTfrOnSFAkdHxH5hd0jKvTYFrEvNIusdbyLN5qn6fnUpSPtxVDGgmF2p76fDQgqZHTiUWXf/D8oU75eFuRoHHG/IIOpkUs2upx4PLH9OsBh6Fwlk5Cx3fkyuI1MFzoveP7lxO+9gXnkuLx2xOeBefJSzpY60YVhqZIyD+5B1GbaP0l9fWf+M19xalayZZGTsdb+sbKLY2kKZKiNtFWj4uPPigS/Oa+8oFixhbLVIzU8R3p+I7wF8WMLbWSLfwvvwEn7ItsmltLFgAAAABJRU5ErkJggg==", "crack_16": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAABrUlEQVR4Aa3BP2gTYRyA4fe7q0OHlEJiQRLCEaFyhUKKhKBQsDoIgtguImIpuJUguNyQ7W5Jh4AIRepUnIJFqZubBCJkyXDUFI051BC8Lj1QM9R/6M8cVDlKEgd9Hv6Vzgjil8RembCd+y2HITRGmboKfodRdIYQvyRoGnSrZGXS3moGDgNoDBObhXebkDRYvDHOMBoDmPG8EErkCAVvviNP54QBFH3il4TYLIybhNbP7rLxdo2XL67AziNIGpDI8UfQAL+DuuQqnT7nzjPHnm/ZfG2AfCR/bZ97G68507vLBechhZUYHOyBVyeo79B+vs+JQlPRp4hwLVNSaZ3EyWOQNAjNnN+jcrPHbx1fWKq0FIc0IubKr9T77g+iVjNFrm9OkErrhJYqLUWExhGptA5Jg1BQ85g/VyTU9Wp0fOEonQjXMiVz+RQkcuDVOfjwk94n4fTUFwpPHrNua2Rl0t5qBg6HxojI3l6GoEGwXeHB9jesalvRV16YltVMkZnlNUoXPxM1RlTQIKh5HL+1q4iwqm0Fi5jxvBhJxUCuZYprmcJfmPG8lBemhf/lF63Ql9tSJmlHAAAAAElFTkSuQmCC", "base_16": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAABkklEQVR4Aa3BQWvTYBzA4d+bZMiUjoJRBhklczgJWGiFXsVeBUEvHkTxEwheck8uvfQLuMvwNJjCjrsGChtCD1EqrKyMhbJc9AXZBiKW7m8jtYTR1oM+D//KZA5JGxK8XArCN92QGQzmufkU0oR5TGaQtCEYBvQjKlIMtjs6ZAqDWQplON4Ex+Xx80VmMZhC0oaQsWtk9NEA2a0KUyhGJG0IhTIsevz25R0UynDegU/vwXHBrjGh25AmqIexUozJblVwXLBrTBTKcLzJRJqgjwac9IdUmweKEUVO7HuyUjKx1xbAccnoVo+T/pA/klR4stVVjJnkbOzr8Nnd68HyqgVLRTJXrXOWVy2sC+HsVKhvdBU5BpeslExwXDK61eNj9IOMvbZAkgqXmeTEvie3Ht0Buwa9fb5/u+DsVPiwN8C+BvceXKEixWC7o0PGLHIqr1+AbqN3tni78xM/OlSMNOvr4vaH2PdvAwfkWeTpNrrV48arz4ocPzpURPC1ZIrrKKaKfU9i3xP+IvY9adbXhf/lFximkdCwULyzAAAAAElFTkSuQmCC", "fracture_32": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAELElEQVR4Ae3Bb0iUdwDA8e/vOUMlk4UelmHWZLbUsFutNXKDZa8Ktp01ooIZe2NL3MagRou155E4Nm9vRhi6YiHMoD/mGphs2qSds9LMjuROg0uufPx3584uN72R/daFgUh3551vBtvnw3+egXmQukWqxcmqVtWjESOF+Vi0htwiD/NhIEZSt0ji0yjN+4VW1ya1r9+pEQOF+Wg9QnrxJM3Vj4mVQgykbpF4OwiaCIyTW+RB2s2SGMQRo15XBqUVCuBlwOMG/U9ioRAlaTdL7Oe4eH0pM6UXTyLtZkmU4ojWyg/odTVRc74Bn3+UoHRjJkuNaaDfJVoKUZB2s+ThbVa88y0zDXjcfHrqPCxbgbxkkkTBQBhSt0i1OFltvZWr9vU7tcm1p9Vs03t8vKcU8RjOfrWW2sZ+Hk39jbvtd3YeqmPBqn2CJ6TdLNUv3lfV4mRVq+rRCEEwTeoWyaI1kLiap0bOsmV7J4OeYXz+UU7+5qAwGxIMQjAtJ6tADnjcjPnvC6Y1OKUszIaVS3IYqEmAgnK8NYdIffMlnkp9FbwdiPx6wROCaZ5jebL16iPe/Ww1va4Mig7cxOcfZSIwTknFRb7e94pgjianpNy2aQfPVB5cxqoEG+dbMqmyGbh8rU4wTWGasaxbFLwex60feiit0AmaCIwTtH+niWit33uYTkc7DpeDogM3yS1bSJXNwOVrdYIZDMxgbRzRju5aopb/OILP7yFoyHePnZt30Nfv1Jijo+WaluD1qmP+B0wExnn41wNuHoYPT1wRzKIwi7GsWwzUJLAuZwPrcjYQ5HA5iEXfkIOglpIkjGXdgudQeA6xtUs0H7lLp6Ody3dgcXIK0Rr0DPPliS58tvWYrE5BCAohiK1dwmdbz+nPS2m8YSNajTds9P98EpFfLwhDIQyRXy9q648LYpCWDLX1xwURKERQuHG77B4CaTdL5qjnwkdy2A97zPslEShE0Fy3jsJs6HVlULhxu3whOUMSRk5Wgdy4t57jZ7qwfF9JJAYi2FWQq25+28KZpkHuuB3UXr+HGPCot3s6NGZx+6Ss/e4Uj6amsLdcoO1SC3cbXla1qh6NEOKIYFXWfZ5JjE9iz2vLsbvvsdtSKQuzYdgP3UM8lZ+5nMT4JIIWJ6ew740p0N2EE0cYUrdIvB0sNabR6Wgn3ZgJfvjDksM2q1Mwg+dYnuSJicA4ifFJBFXZDOx4i7AUIuh1ZeBwOQi68skYgx6nMFmdglmMZd1izH9ftJQkEeTzj1J5cBlbyl/EcyxPEoJCOPZzlFboBLWUJGEs6xZEYLI6xaW9MBEYp7RCp7n6MalFuwnFQAhSt8hedwqblet80+QU1W1ejTmqbvNqkwG/dmEX6oOFJmj/CWvjiMZzKITi7WDiahMmq1MQI5PVKVL0X0nNWsD//rX+ARFPvNM+tV6BAAAAAElFTkSuQmCC", "shard_32": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAEKUlEQVR4Ae3BUWjUdQDA8e///7+zbflHsXOFR3U6lh7e3Vx4kBieYlYQBmqTMB+yab0UFTmqQeOuh2HMKBFB4boGHUETDXbhHhpcrqkPN9qtnXnskJvDM7j91dq18+a8++X/uItDttt2+hDU58N/nsJ9EBMB4X414/Ycj3qokMz9qLZCYpT7IVMhMREQFIwftQkqJFOp1DAPgkIFxERAsHQzeVMhagwp3n7G5O7oSXpYIJlKpIZ5UGQWSEwEBLW7IdlFKVOdkfGjNsE8iKEdggIDC5UahmorlRCJdoFqh/42igwsgJgICKqtkOxiJqY6I+NHbWL5OxGJEiLRLlDtkBqG/jbCwQxFMmWIRLsQEwGxadlTAl21lXK0y9PoxNAOwb3iPhg6STiYoXcgS5FEgUi0C1Q7edVW/pHsQhdwnuJwJsXZ0c/JSw1D7W74rQUSo2iXpzHVGaGhCZ3L3knfjRGJAnHQKcLSX+gaOy5JFMgUhL/8BvrbIO6DZBckuyDZRdH20C66HQouywfkqXZKmXbuAbMFtBC6jTkjpVq9aVaGoHcgSymFghPnNc86sdS9ZuUkGNKQvgbpa1BjpugF9yDdDoWq2AUCbwV589DX7Hu9FlZtAy1EnsmJbv35IQ6Nah4K+jPjHumPR91t0ahECYl7fL9njXh2g4EiU52RUq69k2zMGdlQU8WFdIZz8jRng2vB5ATVjq71iY84J0/Td2NEYg4K9/huWPPUZpa611kVdOmbOdI3c9QsU9Dt27mIrbsUVn/yCp8e/4WDVSqr33sOhk7CWBDXph/wN6t0Dk5x5dZ1D3OQmUFLcETqPH2bWTU0gWqn26FwOJMCLYTOtXeSs28sodWbptuhMB8Ks/hx9Lpnj+0R96qnH6JmmQJmC6zaBo+tBdWOrurxn+k8Pc0+5TZ/nkwz9ruBrV+sZOvzKaqmqghGF7uv3LruoQyZMho7LkmYLcwo7kO7PM0pzyJavWl0H67L4dpyEZ325C2ONCvMRWYuiVEwW8DkJE+1Q9yH1hdDd3Usy+4DOYIrBEvWLybPbGG+ZOZitoDJSZ5qh7gPrS/GTALf5igy1RmZD5kyxJlGQZFqh7iPsD/K1bEspUYTAl128yTdDgXXlosUDbZYBWXIlGO2gMkJqh3iPsL+KEWdp2/z8YkpjvXcoVRwhUDn2jvJfBgox+QE1Q5xH2F/FF3vQJYibyQmkVcvKHjJofD+izLKTw/z7lcpjjQrlCMxC3GmUdDQBFqIsD9K70CWopbgiMQM9tvqBXetXi4RGIJuh8LLv2Y50qzQ2HFJYgYGZtPQBFqIsD9K70AWXUtwRKIMbyQmcdd+W73Y3iDx2aAMcpZyDMxGC6E71nMHbyQmsQDeSEzirv22esE1iXJkZhH2RznwWgRvJCZRIW8kJvG/f7u/AfLfkrwPjnF9AAAAAElFTkSuQmCC", "crack_32": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAEKElEQVR4Ae3BcWhUdQDA8e+7d+fYxZXpc4pHMXes3Hm3ZXDYKkKTCOkfEzZsKqQZISb0z5WrkLsKV0gkDJnCOvrjFFvUlKH7w+lghUQneLpzHXtud6zdBtsT510Obd5+7T12csnd6Z3+EdTnw3+ezEMQyS7h23zL5z8c9VMiEw+jvAYScR6GiRKJZJdg3mSrS1AiE6VK9fMoyJRAJLsEC9diuB3Cak7x/guK70D3hJ8imShFqp9HxUSRRLJLUNEIEx1kUxwWJltdgiKZKFaqn0fJRBFEsktQ0QgTHeSiOCxMtroERTBTgEjsF9jc6JwrvoDyGgrRhmbQiUtvCuZpfSpL9kQk8pCYJxL7BTY3hvIa7proQNe60UnbcAsDsU8xpPqhohEGvJCIow3NoDgsUNeAQQuRk+IBLYRU1ykxR2beRnnMt0z+GdIxEFNw8wrcvELGms2T1CcPsv6d99j9wStQthQsS2DyDKSmsK7bDOZpmB4Dqx2sdrDawWoHqx2mxzCo5znRNs73/ZqfORJZOptWio1by8FeyV2Khwxn7UkGjv9K68cnaRtuQTdwbjkoHtBCGBQPBpsbQyyA1qcyOpImnhBcHZ/F2zsoMU/iHp1NK8XL9WYyFIeFbM5tC1hl8aBrbvyMrUc3MHBuOSgesLkx/LIPbWiG0ZE0GfGE4Or4LN7eQYksEjkcWPeMeHvTArIpDgv/UNeAs/Yku6qa2XNiAC79gE4bmmF0JE1GPCHQXR2fxds7KHEPmRzOxK/5K24t9D1XI5NhXSRzV10D2NzMdr1E23ALuxtSkJoi3HuL5A2BLp4QTKUwnLqc5qvfVIkcZPI4E7/mb3It9lU9X4Z1kQz2Sqh6DZatApsb3RqHj0OdMvV3OljvP86PF8v4/OsVLFv8J8pjYBKCqRR8dHZQIg+ZAo6c1/y+D+t9pKbg8YVgtWMoWwqxAFp4ku1rZ9h7OMY3b33L0ptPs/1gN7s3pZm+PkvyhmDdkahEAWbuJxEHeyUoHgw2N8QCaH0qutGRNJ9sO0s80UPb8BMY7JUwpPIgTNyPvRIUDwabG2IBtD6VXHZVNZOhOCw8CBMFiNOrBRk2N8QChINRRkfSZIsnBLqnqvcS3NKN89UxMi56awQFmCjEXgmKB2xuiAUIB6NkfPfTXzQfuc2h7jtkG9FeROfctoAHYaYQxQM2N8QChINRdD0X0mS0R1QJQ7Vg3hu1Mvtfv8Ef6pc0BVo4tiNJIRJ5iNOrBXUNoIUIB6P0XEiT4e0dlMhhp6taMOfZJRKBy08S3NLN1qMbOLYjyeoDv0vkYCafugbQQoSDUXoupNF5ewclCmiPqBJzdrqqxY7a67R07ON+zOSjhdAd6r5De0SVKEJ7RJWYs9MlBOOLKMREHuFglHe3RGiPqBIlao+oEv/7t/sbDi+TpZJElq4AAAAASUVORK5CYII=", "shard_16": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAABvUlEQVR4Aa3BQUhTARzA4d97b4YGCxnLDpMYBI/eQZuHHZvtEHVRyqBDTLJbl6igd+n03mUII68WRHgKRPRg5xoO5mXEmiuUjXCIr9PDnJRgMv+9FwkP2dYhv4//pdGFOFmx7p+z7JcbNh2odDNwF5wG3Wh0IE5WUFXYypOQfmu+6tq0odJJeAg230Aszq1MH0HiZEUqtwWPShupiC74okl87tdDjsneO6GyAE4Dn4JHnKwQHoI+A1/z+hjjay1WqlNQWYBYnNH0Fwo7NQXP7jVDNpMwkltXNDz2zHvburphcVAC2aX3zhXmZj8xUaxyY/aAB1MDTJR3mG64Np7phmu/WnVtPAoBZdOQwYsa0Us98CHE89f7FNVDjj3rDTP+7aNCgErASG5d2d5q8cfkINkVneVhDd+ifYaxeyonhWgnFsfnFupsJ4E16Fls0eQHJ2kElE1DEpnLEE1CfZX970fsNQXjgsLj4hEPX5wlIf3WfNW1+StEQOLJJLgl3KW3zC39wszXFDy5tC7LwxqjmZ88vakSFCLILeEW6px/9FkhwMzXFBNIRXSJxxTaKpuGlE1D+IdURJdcWhdOy2908qRIcxVQqAAAAABJRU5ErkJggg==", "base_32": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAADtklEQVR4Ae3BT2hbdQDA8e/vpVVbfVK230JnREL/6Ip57So8UBBxB09e6qBFyg4edtRjGB6U5DIovQhl4KQEweChA1soWw+rBop4MEUzW9vYtORR+taRvklthHZr05/NownpSLIm7UHQz4f/PA8noLYmVejDnVD4y2SYOmmcRFMX2BYnoVEntTWpOLQxElDUSaNe2TlOg4c6qK1JRcu7uB7FaW7I8vGbMjQ8lQlTI416ZOc4LRo1UluTCu8AZMYoJdsb2RgJKGqkUavsHKdJowZqa1LhHYDMGOXI9kY2RgKKGgiqUPZ1hW7gys6BdwBXZgyXdwAWgmBb5Dkru+TJdzopcGZSnPtkXlCB4JCyryt0A1dTF0WZMYq8A7C9iCs7B94BWAiCbeGs7CLbG6GnH5cTpyxpghNH9IwLDjRwKPHFN1y89Bz4/CBNysqMgW7g0g1KycuD4MTBiYM0QZoc4cRx3bvFRHSbAkGJ8cELqu9KE/j8FEmTIt3giKYuWAiCNMGJ45ImLt3AlY7gzKRYW81h2Yrl9X2CsSXBIcETxgcvqLffaqBAtjdyhM8P0qRINyAdAWmCbuD68XOclV3WVnMUWLZieX2fYGxJUEJQxvClV9VHl5+hlGxv5Iiefo64d4s8Z2WXtdUcBZatyFte3ycYWxI8wUMZd62HYe9OS+hil4eC5jMeinr6QTfg/m0SX/1Aa8djyG6SiO2w9Zciz7IVm1lct3/LMfRzSlCGhwruWg/Dg4GzobY3nqX5jAd8fmh7D1pfB93A9fs4D6w9WrslvNhCa7ektVvSevZv5POgKcVmFq59vySoQKOK3uFFgc9PWekIzsouL7/iIRFNgm1RzgffJgVVaDyNbYHPD9LEpRuQjuDMpMhbW82RNxHdBtsC2wKfn+PSeBqfH6SJSzcgHcGZSVHORHSbAtneyHFoVKHu9CoKdAPSERLRJGurOUpZtqLI56fUr8EuRRUa1fj8IE3QDUhHSESTFHz93WM+vfmIG1N7lJoYWsTl83McDVQjTdANSEdIRJPkTc/mKBidTwlcnYpD73d7mBhaJK/vWheJaJJqBBWoO72Knn5w4iSiSaZncxQEY0uCMq4GOhUHXjsn6Divkdd3pYlEbIfe4UVBGQ1U0tMPTpxENMn0bI68YGxJUMXofEpw4GqgU8E+Hec18PmBJJU0UIkTJ+/G1B6j8ylBDUbnU4IDVwOdqo/qPFTQp4vQZ0MPGJ1PCer0S+bP8At/7IfaXtK4+ZMT5n//Rv8A4atcK5uP8GQAAAAASUVORK5CYII=", "fracture_16": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAABWklEQVR4AbXBMUsbcRzH4c8vZKkUNWho08Uhi6eBeJsFU4duUofg6gvoGwjSzcVAoYMQaN0FoR3MIHeTKIhDIa0hiDnQxQpxMAcVsRWnryk4hNR/XNrn4b9SqyxdbYk+kvQT14g3N+gngYNaZS0uZ5hdHUaNonBI0sfO/i43t9fEe5e4JHA4G3jH+fY4JytD/F48xMXo0NWWeOLBxRdeTK3z9bjJWMqMLkEkld4UONqbg7jGH5avWoIOG5w3miUmX4Xc3F7z8XOdh2TSz0h5n6B1iuWrRkeSe5avmkJfMMrZS5/3b/nLh0ITCk+xubrhEkQSDkEk0SNBj9xzWFo7ED2W1g7EY9Qq6/X0giayMwoiiXtBJE1kZ5RJe2pXcqJLkm5xje/Nb5ysDJH2zH78lOgYS5ll0p5SgyOMZn/hpEZRCn3h0K7kpEZRPEShr3rJE49oV3JS6It/5Q4aF4wscroGDAAAAABJRU5ErkJggg==", "split_32": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAEG0lEQVR4Ae3BT2xTdQDA8e97bwM2eRniYxh6aRgDF/paZmiiFx47EEnMFoFsMbiD448nDRKYRhJNeyHRTSMhRExqs8QFwwyQrAYOonOLxkNRCivQrCEtyDSUxwJrNjZK93OvWZdK2kILBxP9fPjPU3gCYjwgPK9PebxHI17KJPMkqhpgNM6TkCmTGA8I5tw67BCUSaZcyWGeBoUyiPGAYMlGMqaDVFckefslzdN1JuGlRDLlSA7ztMiUSIwHBLVtkOgjl1ZXya3DDkGJZEqVHOZpkimBGA8Iatsg0Uc+Wl0ltw47BCWooAgxelCg6lgM+z6oaqAY82oKi7iwRTDHHIqy7J2wRAESc8ToQYGqk1HVwLxEH5aA+wTdU0kG45+SkRyG2ja43AmjccyrKbS6SnC1kmEGsRhNlxgcWMs8zQ1mEMl1SmKWzJzQ51/Dzx9BzA+JPkj0QaKPrObgNvqdCoZ9HxmqTi5t63aw2cEMkqG5OWCMkKG5sdzdE6G7vYdcEjlObX9BvNZeBTY78zQ3WYbeQ79ToWb9YgLHZuieSjI4sBY0N5hBMjQ3GarO3Zb3qFm/mAO+SX6RUwyNjUg8RCHH8WHTu04s8Wgzd5i8NsbktTGq70fg5mW4eZmOrQt45Ytpor/NcDx9j8EdNRjv/kFHWwo0NyzfDAuXQ/AIxobvuP5XBetnpvkk8QDLtXu3vTxEIo+uptXiza0LyKXVVfIPrlYMvYf9i1Sag9vgwrdYjPYJ9i9S2bB6kpaLaSxDYyMSBSjk8X38trd2aolnXYNCVvVShXmuVlB1tKO/0j2VpKMtBck7GO0TDO6o4a3gON/cFOzdLPPyKglVPOv5PTHmJQ+FAr6P3/ZudzznWfniQqqXKmCzw8pN8PxaUHUsa9b9SM/JFB3KfYwPk1g6PltFx6ZJml0SshDcScL7P4xIFCBTRGPXFQmbnbxifsyrKU54F3DAN0m/U6HfqWA0XSLXlmMRiSJkHmU0DjY7aG4yVB1ifsyhKJYb19O07Z5hYIWg5WKaDJudxyXzKDY7aG4yVB1ifsyhKPnsX6SSpdVV8jhkihCnGwVZqg4xP6HeCDeup8kVHxVY0hsn6HcqGE2XyDrf2SAoQqYYmx00N6g6xPyEeiNk9Zy8zwdfTnPkzANyDawQWIz2CR5HBcVoblB1iPkJ9UawnD2XJssXjkpk1AvmvOpU2LtZRvnpGfZ8leTQToViJAoQpxsFrlYwg4R6I5w9lyarc2BEIo9djnrBrDXLJAIXoN+p0HIxzaGdCo1dVyTyqKAQVyuYQUK9Ec6eS2PpHBiRKMIXjkrM2uWoF80uiY/PyyCnKaaCQswgliNnHuALRyVK4AtHJWbtctQL/pQoRqaAUG+E3W+E8YWjEmXyhaMS//u3+xsakYA/AWTdfwAAAABJRU5ErkJggg==", "gold_curse_16": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAABpElEQVR4Aa3Bv2sTcRjA4c/3UvAHpknwbjAdLEKhIQ3hwIKLVfGmgEMQIYPo6CQILkKhJIIHbkKGVv+CTM0gnEtA1LFDSJrAYbGkw2VJytm0Urv4mkiEo+QiqM/Dv4owhQzeSrHwvVjacEuE0JjmcBv0Zf6KeLbcvnZXLhkp6ZWXhBAaYaIZaq9/cHxyxDQaE4hnS9p8yci5MxdYWD1AHFOYQDEkni1EM3C4DdEM9x++o95s0u3tsfMixo1XcfzBPonZi4y0Nw1GVLaqFGPSyIv1SKO2tgtz8+B1IHuPkURqHb+iw9w8v3gdVK6uGIowVtpwS7tvzhat51fIxT5z/lYBohmI3+TZnTbMxklaLk8f6Kjr7xVjilPEsyWRWidpXKa9aYC+THrFwR/s060torJVRYBGiA9PvpK0XOhv0S5/I4xGgHi2pFcc/IrOwuoBzbUI/Y87JAp9urVFkpaLNPJCwAxB/S26vT36X2L4n66islXFUK+8JAwdnxyB1yFohlP8io7K1RW0+M143FLQQhp5weswkTTyIo4p/IE4pohjCv/LT0hQnvMWoVZSAAAAAElFTkSuQmCC", "gold_curse_32": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAEeElEQVR4Ae3Bb0icdQDA8e9zPsvp6czmw+YZs1yj2flnqxlIt8HAEUhEuAJf6BYRjNo9IFQkG6zT8GI4enOxGFFmWyNmWLTKF62TXUbUM5m6e2h0bUnbczXvMed2ep7OfvmIF27pbZ5vgvp8+M9LYxnEtZPC4y71NL35dRMpsrEc18+BqbEcNlIkDK+gvwNnTQRheAUpklkGx+4JYAJMjVTZSIEwvKJqZy+xeJRw+0qcNRGE4RWkwEaK1uavISM9i7+ZGqmwsUTC8Ar6Ozg7MED41Eacqh2LsyaCMLyCJbKRAqdqZ1ZeBTcxNZbKxhKIqZ8F/R0kODYdRe9USHDWRBCGV7AEEkkIwyuYr78Dp2onYXNZGcfeuhfnti9JGLk2TLivnvmkgn0Si5CYIwyvYL7sUsgoZtbQCap29pLwW+QKFt03hsWp2rGMXBtmIeG+em5iakjln0jMkJljdh5nw/5RHEoheqcCpkadJ5+EtflrSFibv4aXH+iG8nowNU43hChrnsZyeIfgxa8kLLmrVjPL1KjaY8PiLtJxVcokpDGntWuo6dKhdR7vySscbAtzsC3MD2/8wba7f6HupcfYNvE54RUu+oMhPJs1NjXUQ3YpyDKZk+dZPzbFFxcl3uncxXvHDS5+/zR7H+5jb/UUVa/cg8VdpOOqlFHUoMQciVtEfCViw/5RErr3ZLH9SBSHUogeqIb+Dih/BrJLmXX9HJgaGIN8eizGU68WQ14FVTt7mc9dpOOqlFHUoMQ8adyitWuo6dKhdR6fP47l2S130d47yfXxUZ53hMjcXgvZpZBRDCsUGNMhswDkcTbeP0bfZ79T13qD+dxFOq5KGUUNStwijQW0dg01XTq0zuPzx2nvnSTUkoPPH8fnj9NYC1w9C+IqjOlgajAexgyE+Kl/ik0N9eza+C0fnM7F4i7ScVXKKGpQYgESSUR8JWLD/lEsDqWQhNMNV8lbvwIK7sNiBkJc/nWa7UeiJIRacuj57gauShlFDUosIo0kWruGmmIXGz1HT0RI0APVZE6ex7wwRWbhajAGqXhtFa+3FNL4nIPGxyc5+PE4Pn+c998tx/5kQCIJmSXQOxXq3Jfx90wQi0cZ+WgQp2pn5NowjqphYvEolpFvtpC79Qx3wsYd0gPVWPw93cTiUSy5tSa6b4yEjPQsZuVVcKdsJCEMr6C/g1mmRp0nn/lCLTk4dk/wD6bGyI8vkLv1DMLwCpKwcRtO1Y4eqAZjEH9PN7F4FEvbE3YsAwfSmC8jPYvcrWfA1HjkoUfB1EhG5jb0ToU692X8PRPE4lHanrDjqpSxKGpQYkbEVyKYUdY8jSUjPQuMQaCI25FYhDC8Irf4bUItOZQ1T3N4h8BVKWNR1KDEAiK+EsGMsuZpLOH2lThVO3qgGqlgn8QCZJJwKIXkrR9j4ACzFDUokYSiBiVmRHwlghlVzUXkK4CpsRiZJHTfGOaFKRQ1KLEEihqUmBHxIWo/fJBkbCzG1DAvTKGoQYkUKWpQOnXkTzAG+d+/1l+hlsBLnF46ngAAAABJRU5ErkJggg=="};
 const styles=['base','crack','split','shard','fracture','gold_curse'];
 const names=['金の星','亀裂','分岐','破片','崩壊','黄金の呪い'];
 const stage=(p,gold=false)=>gold?5:p>=180?4:p>=150?3:p>=130?2:p>=110?1:p>=100?0:-1;
 function read(s,r,value=Retune.value(s,r)){
   const pt=FragmentPoints.display(value),level=stage(pt,r.types.includes('eldora'));
   return {pt,level,name:names[level]};
 }
 function mark(level,size){
   const i=document.createElement('img');i.className='chart-star';i.width=i.height=size;
   i.alt=names[level];i.title=i.alt;i.onerror=()=>{i.hidden=true};
   i.src=images[styles[level]+'_'+(size===16?16:32)];return i
 }
 function signal(crack){
   try{
     if(!window.GameSound?.enabled)return;
     const bus=window.GameSound.channel();if(!bus)return;
     const edited=window.R47Foley?.play(bus,crack?'fragment':'shard');
     if(edited)return edited;
     const {context:c,output}=bus;
     const at=c.currentTime,master=c.createGain();master.connect(output);
     const notes=crack?[1750,3060,950]:[659,988,1318];
     notes.forEach((hz,j)=>{
       const tone=c.createOscillator(),gain=c.createGain(),t=at+j*(crack?.013:.065),end=t+(crack?.078:.22);
       tone.type=crack?'triangle':'sine';tone.frequency.setValueAtTime(hz,t);
       if(crack)tone.frequency.exponentialRampToValueAtTime(hz*.37,end);
       gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(crack?.105:.072,t+.003);
       gain.gain.exponentialRampToValueAtTime(.0001,end);
       tone.connect(gain);gain.connect(master);tone.start(t);tone.stop(end+.004)
     });
     return ()=>{master.disconnect()}
   }catch{}
 }
 function reveal(s,r,before){
   const {pt,level,name}=read(s,r);
   if(level<0||before!=null&&level===read(s,r,before).level)return;
   const short=s.fragments.routes.some(x=>x.id!==r.id&&read(s,x).level===level);
   const animated=BattleSettings.mode!=='off'&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
   const d=document.createElement('dialog');
   d.className='star-result';d.setAttribute('aria-label','調律の結果');
   d.innerHTML='<small>調律成功</small><div class="star-sky"></div><strong></strong><p></p><button type="button" class="primary fr-button">演出を送る</button>';
   const sky=d.querySelector('div'),btn=d.querySelector('button'),msg=d.querySelector('p');
   sky.append(mark(0,64));d.querySelector('strong').textContent=BattleData.RANKS[r.rank]+'級　'+pt+' pt';
   document.body.append(d);
   return new Promise(resolve=>{
     let done=false,broken=false,t1,t2,cancel,ready=0;
     function crack(){
       if(broken)return;broken=true;
       sky.replaceChildren(mark(level,64));msg.textContent=name;
       if(animated&&!done&&level===3){
         const tip=mark(level,64);tip.setAttribute('aria-hidden','true');tip.className+=' shard-tip';sky.append(tip)
       }
       sky.dataset.phase=String(level);
       if(animated&&!done&&level>0){sky.classList.add('cracked');cancel=signal(true)}
     }
     function settle(){
       clearTimeout(t1);clearTimeout(t2);done=true;crack();sky.classList.remove('cracked');sky.querySelector('.shard-tip')?.remove();
       btn.textContent='概要へ';ready=performance.now()+350
     }
     function close(){
       clearTimeout(t1);clearTimeout(t2);cancel?.();
       d.close();d.remove();
       // A double tap must not land on the underlying launch button.
       const block=e=>{e.preventDefault();e.stopImmediatePropagation()};
       document.addEventListener('click',block,true);
       setTimeout(()=>document.removeEventListener('click',block,true),380);resolve()
     }
     d.onclick=()=>{if(!done){cancel?.();settle()}else if(performance.now()>=ready)close()};
     d.oncancel=e=>{e.preventDefault();close()};
     d.onkeydown=e=>{e.stopPropagation();if(e.repeat)e.preventDefault()};
     try{d.showModal();btn.focus()}catch{d.remove();resolve();return}
     if(!animated){settle();return}
     cancel=signal(false);t1=setTimeout(crack,short?375:525);t2=setTimeout(settle,short?710:1070)
   })
 }
 return Object.freeze({read,stage,mark,reveal});
})();

