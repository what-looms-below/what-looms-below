export const battleOverlay = `<ol class="turn-order" aria-label="Initiative order" hidden></ol>
      <div class="attack-targets"></div>
      <div class="spell-layer" aria-hidden="true"></div>
      <aside class="sight-key" hidden aria-label="Enemy line of sight">
        <strong>Enemy sight</strong>
        <div class="sight-colors"><span>Seen</span><span>Dim</span><span>Dark</span><span>Cover</span></div>
        <div class="sight-hint">Hide on moons or shields. Dim light alone won’t hide you.</div>
        <div class="sight-status" role="note"></div>
        <small>Click Hide to keep this view while moving.</small>
        <button id="hide-here" hidden>Hide here</button>
      </aside>
      <div class="actor-highlight" aria-hidden="true" hidden></div>
      <details class="battle-history" hidden>
        <summary>Battle log</summary>
        <div role="log" tabindex="0" aria-label="Battle log"></div>
      </details>
      <div class="battle-die" hidden><canvas width="480" height="480"></canvas><span></span></div>
      <dialog class="reaction" aria-labelledby="reaction-title">
        <form method="dialog">
          <strong id="reaction-title">Opportunity attack</strong>
          <div></div>
          <select aria-label="Melee weapon"></select>
          <select id="cleave-target" aria-label="Cleave target on hit" hidden></select>
          <select id="reaction-push" aria-label="Push distance" hidden></select>
          <label hidden><input type="checkbox" checked id="reaction-mastery"> Use mastery</label>
          <button value="attack">Use reaction</button>
          <button value="pass">Pass</button>
        </form>
      </dialog>
      <section class="defeat" hidden aria-labelledby="defeat-title">
        <h2 id="defeat-title">Game over</h2>
        <button>Retry</button>
      </section>`;

export const battleBar = `<div class="battle-bar" hidden>
      <span class="health"></span>
      <strong aria-live="polite"></strong>
      <select id="weapon" aria-label="Weapon, unarmed action or combat cantrip"></select>
      <select id="burst-type" aria-label="Sorcerous Burst damage type" hidden></select>
      <select id="push-distance" aria-label="Push distance" hidden></select>
      <label hidden><input type="checkbox" checked id="use-mastery"> Use mastery</label>
      <button id="attack">Attack</button>
      <span class="spell-panel" hidden>
        <i aria-hidden="true"></i>
        <select aria-label="Prepared level 1 spell"></select>
        <select id="orb-type" aria-label="Chromatic Orb damage" hidden>
          <option>fire</option><option>acid</option><option>cold</option><option>lightning</option><option>poison</option><option>thunder</option>
        </select>
        <button>Cast L1</button>
        <button id="finish-spell" hidden>Cast now</button>
      </span>
      <button id="drop-focus" hidden></button>
      <button id="eat-berry" hidden></button>
      <button id="magic-jump" hidden>Jump</button>
      <button id="magic-dash" hidden>Bonus Dash</button>
      <button id="escape-vines" hidden>Escape vines</button>
      <button id="dash">Dash</button>
      <button id="posture" title="Drop prone for free or stand for half your Speed">Drop prone</button>
      <button id="release" hidden>Release</button>
      <button id="dodge" title="Until your next turn, visible attackers have disadvantage and you have advantage on Dexterity saves">Dodge</button>
      <button id="hide" aria-pressed="false">Hide</button>
      <select id="aid-skill" aria-label="Assist skill" hidden><option>Stealth</option><option>Medicine</option></select>
      <button id="battle-help">Help</button>
      <button id="utilize" hidden>Utilize</button>
      <button id="disengage" title="Move without provoking opportunity attacks for the rest of this turn">Disengage</button>
      <button id="second-wind" hidden></button>
      <button id="staff" title="Bonus action · Enchant your staff for 10 rounds" hidden>Shillelagh</button>
      <button id="end-turn">End turn</button>
    </div>`;
