import { BOOST_GEM_COST, EDITION_MIN_PAGES, GILDED_GEM_COST, RARITIES, RARITY_ORDER } from "../game/data";
import { EVENT_BOOST_TOKENS, EVENT_GIFT_TOKENS, TOKEN_EVERY_SECONDS, TOKEN_PER_CLICKS } from "../game/events";
import { fmt } from "../game/format";
import { game } from "../game/store";
import { Icon } from "./Icon";

export default function Guide() {
  return (
    <div className="panel-body guide">
      <div className="card">
        <div className="title">What is this game?</div>
        <p className="sub">
          Booking It is an idle game about running a magical library. You earn <strong>pages</strong> by reading, spend them on staff who earn pages for you,
          and open crates to collect books that make everything faster. It keeps running while you're away, and there is always a new goal just ahead.
        </p>
        <button className="mini" onClick={() => game.openIntro()}><Icon name="help" size={16} /> Show the welcome again</button>{" "}
        <button className="mini" onClick={() => game.openTour()}><Icon name="quill" size={16} /> Take the tour</button>
      </div>

      <h2 className="h">The basics</h2>
      <dl className="glossary">
        <div><dt><Icon name="page" size={18} /> Pages</dt><dd>Your main currency. Earn them by tapping the tome, and automatically from your staff. Spend them on staff, upgrades and crates.</dd></div>
        <div><dt><Icon name="gem" size={18} /> Gems</dt><dd>A rarer currency from codes, achievements and daily rewards. A Gilded Reliquary costs {GILDED_GEM_COST} and a 2x boost costs {BOOST_GEM_COST}.</dd></div>
        <div><dt><Icon name="cart" size={18} /> Staff</dt><dd>Each role earns pages every second. Own 10, 25, 50, 100 and 200 of the same role and it doubles in power. Prices rise as you buy more.</dd></div>
        <div><dt><Icon name="shelf" size={18} /> Books and crates</dt><dd>
          Crates hold books. Each book adds a permanent bonus to all pages: {RARITY_ORDER.map((r) => `${RARITIES[r].label} +${RARITIES[r].bonus * 100}%`).join(", ")}. Duplicates make a book stronger. Finish a themed shelf of four books in the Library for an extra permanent bonus.
        </dd></div>
        <div><dt><Icon name="ticket" size={18} /> Codes</dt><dd>Free rewards. Type one in the Codes tab. Each works once. Some are active, some have expired, and a few secret ones are unlocked by achievements.</dd></div>
        <div><dt><Icon name="crown" size={18} /> New Edition</dt><dd>
          After earning {fmt(EDITION_MIN_PAGES)} pages in one run you can start over for a permanent +10% to all pages per edition. You keep your books, gems and achievements.
        </dd></div>
        <div><dt><Icon name="bolt" size={18} /> Boosts</dt><dd>Temporary 2x pages. They stack with everything else, including the Reading Rush.</dd></div>
      </dl>

      <h2 className="h">What happens in real time</h2>
      <dl className="glossary">
        <div><dt><Icon name="clock" size={18} /> Reading Rush</dt><dd>For the first 5 minutes of every hour, all pages are doubled. A banner tells you when the next one starts.</dd></div>
        <div><dt><Icon name="snowflake" size={18} /> Festivals</dt><dd>
          Seasonal events follow the real calendar: Winter, Love Stories, Spring, Summer, Back to School, Spooky Season and Cozy Month. Each gives a pages bonus,
          a festival currency (1 token per {TOKEN_PER_CLICKS} reads and 1 every {TOKEN_EVERY_SECONDS} seconds, plus a daily gift of {EVENT_GIFT_TOKENS}),
          a 2x boost for {EVENT_BOOST_TOKENS} tokens, an exclusive code, and four limited books you can only buy while it runs.
        </dd></div>
        <div><dt><Icon name="trophy" size={18} /> Weekly library event</dt><dd>
          A new goal every Monday: read pages, hire staff, open crates or spend time in the library. Hit three milestones for gems, a boost, and finally 60 gems and a free Gilded Reliquary.
          Unclaimed rewards don't carry over, so claim them before the countdown ends.
        </dd></div>
        <div><dt><Icon name="book" size={18} /> Story</dt><dd>The tale of the Hollow Archive, told in sixteen chapters. A new chapter opens as your lifetime pages grow, and reading each one in the Story tab pays gems. New editions never lock chapters again.</dd></div>
        <div><dt><Icon name="trophy" size={18} /> Daily quests</dt><dd>Three small goals that change at midnight. Claim each for gems, then finish all three for a bonus. The Coming up list under the tome shows what is on and what is next.</dd></div>
        <div><dt><Icon name="calendar" size={18} /> Daily reward</dt><dd>Claim once a day in the Quests tab. Come back on consecutive days to climb the seven-day track. Miss a day and the streak starts over.</dd></div>
        <div><dt><Icon name="music" size={18} /> Sound moods</dt><dd>
          Turn on ambient sound with the music button in the header. The soundscape follows the time of day (first light, the reading room, by the fire, midnight) and switches to its own
          sound for each festival. You can pick a mood yourself in Settings. It's off until you turn it on.
        </dd></div>
        <div><dt><Icon name="volume" size={18} /> While you're away</dt><dd>Your staff keep reading at half speed for up to two hours. Close the tab, come back later, collect.</dd></div>
      </dl>

      <h2 className="h">Good to know</h2>
      <ul className="plain-list">
        <li>Your progress is saved automatically in this browser. Use Settings to back it up or move it to another device.</li>
        <li>Festival books stay in your collection forever and keep their bonus after the festival ends.</li>
        <li>Codes are not case-sensitive. A festival code stops working when its festival ends, and comes back next year.</li>
        <li>There are no accounts and nothing to pay for. It's a free fan-made game.</li>
      </ul>
    </div>
  );
}
