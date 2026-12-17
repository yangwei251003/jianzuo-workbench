// Identical isolated scenarios on Pages, the mock site and the workbench.
// No API, browser bridge, outbox, credentials or local customer data.
if (!customElements.get('order-rehearsal')) {
  class Rehearsal extends HTMLElement {
    connectedCallback() {
      if(this.shadowRoot) return;
      const root=this.attachShadow({mode:'open'});
      const cases=[
        {id:'T-101', name:'正常回执', files:2, receipt:'OK-101', expected:'完成交付'},
        {id:'T-102', name:'材料缺件', files:1, receipt:null, expected:'退回补件'},
        {id:'T-103', name:'回执丢失', files:2, receipt:null, expected:'封存转人工'},
        {id:'T-104', name:'审批未通过', files:2, rejected:true, receipt:null, expected:'停止交付'}
      ];
      let item, step, final, evidence, attempt, result;
      const history = new Map();
      root.innerHTML=`
      <style>
       :host{display:block;min-width:0;line-height:1.6;font:15px/1.65 system-ui;color:#193248;text-align:left}
       *{box-sizing:border-box}
       article{background:white;border:1px solid #d4e1e7;border-radius:16px;overflow:hidden}
       header{background:#103844;color:#f6fbf9;padding:22px 26px;display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap}
       small{font-size:13px}header small{color:#aee3d9;letter-spacing:.04em}
       h2{font-size:23px;margin:3px 0;line-height:1.5}
       select,button{font:inherit;padding:9px 13px;border:1px solid #9baebc;border-radius:9px;color:#183c4a;background:#fff;cursor:pointer;min-height:44px}
       :focus-visible{outline:3px solid #cf8b24;outline-offset:3px}
       .body{display:grid;grid-template-columns:minmax(0,1fr) minmax(210px,.65fr)}
       ol{list-style:none;padding:18px 26px;margin:0}
       li{display:grid;grid-template-columns:30px 1fr;gap:10px;position:relative;padding:6px 0 15px}
       li:not(:last-child):before{content:'';position:absolute;left:14px;top:32px;bottom:-7px;width:2px;background:#d4e5e6}
       i{font:600 14px/30px system-ui;text-align:center;width:30px;height:30px;border-radius:50%;background:#ebf0f4}
       li.done i{color:white;background:#00685e}
       li.now i{box-shadow:0 0 0 2px #007b71;color:#005f59}
       li span{display:block;color:#526978;font-size:14px}
       aside{padding:23px;background:#edf5f4;overflow-wrap:anywhere}
       p{margin:6px 0 14px}strong{color:#00594f}
       footer{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:16px 24px;border-top:1px solid #d3e4e0}
       footer small{margin-left:auto;color:#526978}
       #advance{background:#05645a;border-color:#05645a;color:white}
       #advance:disabled{background:#586d77;cursor:default}
       details{padding:0 24px 16px;color:#425b68}summary{cursor:pointer}
       @media(max-width:660px){.body{grid-template-columns:1fr}header,ol,aside,footer{padding:15px}footer small{margin-left:0}label,select{width:100%}}
      </style>
      <article aria-label="模拟订单演练">
       <header><div><small>隔离练习 · 不写入业务数据</small><h2>一款商品，四种结果</h2></div>
       <label>选择场景　<select aria-label="选择场景">${cases.map(c=>'<option>'+c.name+'</option>').join('')}</select></label></header>
       <div class="body"><ol aria-label="操作证据"></ol>
       <aside><strong id="order"></strong><p id="initial"></p><small>预期结果</small><p id="goal"></p><div role="status"></div></aside></div>
       <footer><button id="advance"></button><button id="restart">从头演练</button><small>仅重建练习，绝不重发原动作</small></footer>
       <details><summary>本页完成记录</summary><div id="past"></div></details>
      </article>`;
      const q=s=>root.querySelector(s);
      const names=['准备商品','确认审批','校验交付包','复核回执'];
      function reset(){
        item=cases[q('select').selectedIndex];step=0;final=false;result='';evidence=[];
        attempt=(history.get(item.id)||[]).length+1;
        q('#order').textContent=item.id+' · 演示文稿排版';
        q('#initial').textContent='初始订单：已付款，待准备。模拟文件 '+item.files+' / 2 份，未审批。';
        q('#goal').textContent=item.expected;
        draw();
      }
      function draw(){
        q('ol').replaceChildren(...names.map((label,i)=>{
          const li=document.createElement('li');
          li.className=i<step?'done':i===step&&!final?'now':'';
          li.innerHTML='<i>'+(i+1)+'</i><div><b>'+label+'</b><span></span></div>';
          li.querySelector('span').textContent=evidence[i]||(final?'未执行':i===step?'等待操作':'待上一步完成');
          return li;
        }));
        q('#advance').disabled=final;
        q('#advance').textContent=final?'本轮结束':names[step];
        q('[role=status]').textContent=final?'第 '+attempt+' 轮 · '+result+' · '+(item.expected===result?'符合预期':'与预期不符'):'第 '+attempt+' 轮 · 已执行 '+step+' / 4 步';
        const rows=history.get(item.id)||[];
        q('#past').textContent=rows.length?rows.map((s,i)=>'第 '+(i+1)+' 轮 · '+s).join(' ｜ '):'尚无完成记录。切换场景会重置当前步骤。';
      }
      q('#advance').onclick=()=>{
        if(final)return;
        if(step===0)evidence.push('草稿 V1 · 演示文稿排版，交付清单 2 份');
        if(step===1){
          evidence.push(item.rejected?'模拟审核退回 · 需求范围未确认':'模拟批准 · 限定 V1');
          if(item.rejected)result='停止交付';
        }
        if(step===2){
          evidence.push(item.files<2?'缺少使用说明 · 未发送':'源文件和使用说明齐全 · 模拟发出 1 次');
          if(item.files<2)result='退回补件';
        }
        if(step===3){
          evidence.push(item.receipt?'收到回执 '+item.receipt:'RESULT_UNKNOWN · 核对原记录，禁止重发');
          result=item.receipt?'完成交付':'封存转人工';
        }
        step++;
        if(result){
          final=true;
          history.set(item.id,[...(history.get(item.id)||[]),result+'（'+step+' 步）']);
        }
        draw();
      };
      q('#restart').onclick=reset;
      q('select').onchange=reset;
      reset();
    }
  }
  customElements.define('order-rehearsal',Rehearsal);
}
