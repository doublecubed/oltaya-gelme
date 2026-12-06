"""Oltaya Gelme! Monte Carlo simulation: v0.2 rules vs v0.3 fixes.

Abstract model. Numbers are assumptions stated in ASSUMPTIONS; the point is to compare
rule sets and strategies under the same assumptions, not to predict exact win rates.
"""
import random
from dataclasses import dataclass, field
from statistics import mean

# ---------------------------------------------------------------- decks
# Sender types: kurum_k (registered institution), kurum_t (imitation), bilinmeyen (unknown number),
# tanidik_k (known contact, saved number), tanidik_y (known name, new number)
GONDEREN = ['kurum_k'] * 6 + ['kurum_t'] * 5 + ['bilinmeyen'] * 5 + ['tanidik_k'] * 4 + ['tanidik_y'] * 4
SENDER_WEAK = {'kurum_k': 0, 'kurum_t': 1, 'bilinmeyen': 1, 'tanidik_k': 0, 'tanidik_y': 1}
# Bahane: weak signal (acele/korku/fazla iyi) 14 of 30, 12 have a name slot (hitap)
BAHANE = [{'weak': 1 if i < 14 else 0, 'hitap': (i % 5) < 2} for i in range(30)]
# Istek kinds
ISTEK = ['kod'] * 5 + ['para'] * 6 + ['link'] * 5 + ['bilgi'] * 3 + ['uygulama'] * 3 + ['zararsiz'] * 2
# v0.2 fixed hook values per Istek strip (additive rule); uygulama carries a shield
ISTEK_HOOK_V2 = {'kod': 2, 'para': 1, 'link': 1, 'bilgi': 1, 'uygulama': 0, 'zararsiz': 0}
GIZLI_IZ_SHARE = 0.4   # share of link strips whose danger is only visible after Dogrula (gizli iz)


def truth_v2(g, b, i):
    """v0.2: shield = harmless, else hooks >= 2 = olta. Hooks are per-strip constants."""
    if i == 'uygulama':
        return False
    return SENDER_WEAK[g] + b['weak'] + ISTEK_HOOK_V2[i] >= 2


def truth_v3(g, b, i):
    """v0.3: the Istek strip's hidden table decides by sender type; '?' falls back to weak-signal count."""
    inst = g in ('kurum_k', 'kurum_t')
    if i == 'uygulama':
        return False                                   # Altin Kural 5
    if i == 'kod':
        return True if inst else (g != 'tanidik_k' or b['weak'] == 1)  # institutions never ask for codes
    if i == 'para':
        if inst:
            return True                                # Altin Kural 2
        if g == 'tanidik_k':
            return b['weak'] == 1                      # saved contact asks money calmly = real
        return True
    if i == 'link':
        return g != 'kurum_k' or b['weak'] == 1        # imitation domain or pressure = olta
    weak = SENDER_WEAK[g] + b['weak'] + (1 if i == 'bilgi' else 0)
    return weak >= 2


def kind_of(g, b, i, rules):
    """How hard the message is to read: clear, fuzzy, gizli (hidden trace), tanidik."""
    if g in ('tanidik_k', 'tanidik_y'):
        return 'tanidik'
    if i == 'link' and random.random() < GIZLI_IZ_SHARE:
        return 'gizli'
    if i in ('kod', 'uygulama') or (rules == 'v3' and i == 'para' and g.startswith('kurum')):
        return 'clear'
    return 'fuzzy'


# ---------------------------------------------------------------- real deck from kartlar.json (optional)
import json as _json, os as _os
KARTLAR = None
_KP = _os.path.join(_os.path.dirname(_os.path.abspath(__file__)), '..', 'veri', 'kartlar.json')
if _os.path.exists(_KP):
    KARTLAR = _json.load(open(_KP, encoding='utf-8'))
def _uy(a, c):
    return a == 'hepsi' or c == 'hepsi' or a == c
def deck_message():
    k = KARTLAR
    g = random.choice(k['gonderen'])
    b = random.choice([b for b in k['bahane'] if _uy(g['uygun'], b['uygun'])])
    i = random.choice([i for i in k['istek'] if _uy(g['uygun'], i['uygun']) and _uy(b['uygun'], i['uygun'])])
    r = i['tablo'][g['sinif']]
    olta = True if r == 'olta' else False if r == 'gercek' else g['zayif'] + b['zayif'] + i['kanca'] >= 2
    if g['sinif'].startswith('tanidik'):
        kind = 'tanidik'
    elif 'gizli_iz' in i:
        kind = 'gizli'
    elif r != 'say':
        kind = 'clear'
    else:
        kind = 'fuzzy'
    return g, b, i, olta, kind


ASSUMPTIONS = dict(
    acc={'clear': 0.88, 'fuzzy': 0.66, 'gizli': 0.50, 'tanidik': 0.70},  # solo read accuracy, day 1
    talk_bonus=0.07,      # table talk (not on personal messages)
    learn_per_day=0.02,   # accuracy gain per day
    ask_answer_v3=2 / 3,  # v0.3 answer card: the asked player picks up
)


@dataclass
class Rules:
    name: str
    real_reward: str = 'zaman'      # 'zaman' (+1 Time tomorrow) or 'gorev' (+1 task)
    bildir_tokens: int = 99         # Engelle ve bildir per evening for the group
    tanidik_free_sure: bool = True  # asking the impersonated player always answers
    nermin_daily_cap: int = 99
    hedefli_penalty: int = 2
    help_bonus_cap: int = 99        # endeks +1 from Yardim per day (group)
    bag_cap: int = 99               # max messages per player per evening
    quiet_guarantee: bool = False   # player with no message 2 evenings running gets one first
    truth: str = 'v2'
    guess_reward: str = 'zaman'     # 'zaman' (+1 Time tomorrow) or 'kelime' (a word card)
    scan_escalate: bool = False     # from day 3 the night scans two categories
    shortcut_opens: bool = False    # a shortcut leaves one of your accounts open (lock off, password down one)
    false_block_penalty: int = 0     # endeks lost when a real message is blocked
    city_drift: int = 0             # endeks lost every night to scams elsewhere in the city
    days: int = 5
    target_tasks: int = 24


V2 = Rules('v0.2')
V3 = Rules('v0.3', target_tasks=24, real_reward='gorev', bildir_tokens=2, tanidik_free_sure=False, nermin_daily_cap=1,
           hedefli_penalty=1, help_bonus_cap=1, bag_cap=2, quiet_guarantee=True, truth='v3',
           guess_reward='kelime', scan_escalate=True, shortcut_opens=True, city_drift=1,
           false_block_penalty=1)


@dataclass
class Player:
    idx: int
    sharer: bool = False
    accounts: dict = field(default_factory=dict)   # name -> {'pw':0..2,'lock':bool,'fallen':bool}
    vitrin: int = 0
    tomorrow: int = 0
    words: int = 0
    msgs: int = 0
    quiet: int = 0


SCANS = [('lock', 'banka'), ('pw', 'eposta'), ('vitrin', 'sosyal'), ('lock', 'sosyal'), ('pw', 'banka'),
         ('lock', 'eposta'), ('pw', 'sosyal')]


def new_game(n, rules, sharer=True):
    ps = []
    for k in range(n):
        p = Player(k, sharer=(sharer and k == 0))
        p.accounts = {a: {'pw': random.choices([0, 1, 2], [0.5, 0.3, 0.2])[0], 'lock': False, 'fallen': False}
                      for a in ('eposta', 'banka', 'sosyal')}
        ps.append(p)
    return ps


def vulnerable(p, scan):
    kind, acc = scan
    a = p.accounts[acc]
    if a['fallen']:
        return False
    if kind == 'lock':
        return not a['lock']
    if kind == 'pw':
        return a['pw'] < 1
    return p.vitrin > 0 and not a['lock']


def protect_cost(p, scan):
    kind, acc = scan
    return 1   # a lock or one more word: 1 Zaman


def play(rules, strategy, n=4, seed=None, sharer=True, stats=None):
    """strategy: smart | allblock | allact | allverify | rush | swap"""
    rnd = random.Random(seed)
    random.seed(rnd.random())
    A = ASSUMPTIONS
    ps = new_game(n, rules, sharer)
    endeks, tasks = 6, 0
    target_tasks = rules.target_tasks if n == 4 else round(rules.target_tasks * n / 4)
    bag_extra = {p.idx: 0 for p in ps}        # shortcut tokens
    hijacked = []
    log = dict(msgs=0, hedefli=0, verify=0, asks=0, olta_acted=0, false_block=0, blocked=0, real=0,
               modifiers=0, help_bonus=0, falls=0, msg_per_player=[0] * n, quiet_evenings=0, endeks_min=6,
               firstguess_right=0, lost=False, mem_wrong=0, tan_total=0, tan_wrong_act=0, remember=0)
    task_deck = [True] * 14 + [False] * 34     # True = needs sharing
    random.shuffle(task_deck)
    for day in range(rules.days):
        scans = [SCANS[day % len(SCANS)]]
        if rules.scan_escalate and day >= 2:
            scans.append(SCANS[(day + 3) % len(SCANS)])
        help_bonus_today = 0
        # ---------------- daytime
        zaman = {p.idx: max(1, 3 + p.tomorrow) for p in ps}
        for p in ps:
            if p.tomorrow:
                log['modifiers'] += 1
            p.tomorrow = 0
        # recover fallen accounts first (each costs endeks every night)
        for p in ps:
            for a in p.accounts.values():
                if a['fallen'] and zaman[p.idx] >= 2 and strategy != 'rush':
                    a['fallen'] = False
                    a['lock'] = True
                    zaman[p.idx] -= 2
                    hijacked = [h for h in hijacked if h != p.idx]
        # protect against tonight's announced scan(s)
        for p, scan in [(p, sc) for sc in scans for p in ps]:
            if vulnerable(p, scan) and scan[0] == 'pw' and p.words > 0:
                p.words -= 1
                p.accounts[scan[1]]['pw'] = 1
                continue
            if vulnerable(p, scan):
                payer = p
                if strategy == 'swap' or zaman[p.idx] == 0:
                    others = [q for q in ps if q is not p and zaman[q.idx] > 0]
                    if others:
                        payer = max(others, key=lambda q: zaman[q.idx])
                if zaman[payer.idx] >= 1:
                    zaman[payer.idx] -= 1
                    kind, acc = scan
                    if kind == 'pw':
                        p.accounts[acc]['pw'] = 1
                    else:
                        p.accounts[acc]['lock'] = True
                    if payer is not p and help_bonus_today < rules.help_bonus_cap:
                        endeks = min(12, endeks + 1)
                        help_bonus_today += 1
                        log['help_bonus'] += 1
        # swap strategy: spare Zaman goes to locking each other's other accounts for endeks
        if strategy == 'swap':
            for p in ps:
                for q in ps:
                    if q is p or zaman[p.idx] < 1 or help_bonus_today >= rules.help_bonus_cap:
                        continue
                    for a in q.accounts.values():
                        if not a['lock'] and not a['fallen'] and zaman[p.idx] >= 1 and help_bonus_today < rules.help_bonus_cap:
                            a['lock'] = True
                            zaman[p.idx] -= 1
                            endeks = min(12, endeks + 1)
                            help_bonus_today += 1
                            log['help_bonus'] += 1
                            break
        # tasks
        for p in ps:
            while zaman[p.idx] >= 1 and task_deck:
                needs_share = task_deck[0]
                if needs_share and not p.sharer and len(task_deck) > 1 and not task_deck[1]:
                    task_deck[0], task_deck[1] = task_deck[1], task_deck[0]
                    needs_share = False
                shortcut = strategy in ('rush', 'allblock_rush') or p.sharer or zaman[p.idx] == 1
                cost = 1 if shortcut else 2
                if zaman[p.idx] < cost:
                    break
                zaman[p.idx] -= cost
                task_deck.pop(0)
                tasks += 1
                if shortcut:
                    bag_extra[p.idx] += 1
                    if rules.shortcut_opens:
                        a = p.accounts[random.choice(['eposta', 'banka', 'sosyal'])]
                        a['lock'] = False
                        a['pw'] = max(0, a['pw'] - 1)
                if needs_share:
                    p.vitrin += 1
        # ---------------- evening
        bag = []
        for p in ps:
            bag += [p.idx] * (1 + p.vitrin + bag_extra[p.idx])
        random.shuffle(bag)
        received = {p.idx: 0 for p in ps}
        order = []
        if rules.quiet_guarantee:
            order += [p.idx for p in ps if p.quiet >= 2]
        for t in bag:
            if len(order) >= n:
                break
            if order.count(t) >= rules.bag_cap:
                continue
            order.append(t)
        order = order[:n]
        bildir_left = rules.bildir_tokens
        nermin_used = 0
        for t in order:
            p = ps[t]
            received[t] += 1
            p.msgs += 1
            log['msgs'] += 1
            log['msg_per_player'][t] += 1
            # build message
            if hijacked and rnd.random() < 0.9:
                src = hijacked.pop(0)
                g, b, i = 'tanidik_y', BAHANE[0], 'para'
                is_olta = True
                kind = None
            elif rules.truth == 'deck':
                g, b, i, is_olta, kind = deck_message()
                b = dict(hitap=bool(b['hitap']), weak=b['zayif'])
            else:
                g, b, i = random.choice(GONDEREN), random.choice(BAHANE), random.choice(ISTEK)
                is_olta = truth_v2(g, b, i) if rules.truth == 'v2' else truth_v3(g, b, i)
                if rules.truth == 'v3' and truth_v2(g, b, i) != is_olta:
                    log['mem_wrong'] += 1
            if rules.truth != 'deck' or kind is None:
                kind = kind_of(g, b, i, rules.truth)
            hedefli = b['hitap'] and p.vitrin > 0 and random.random() < min(1, 0.35 * p.vitrin)
            if hedefli:
                log['hedefli'] += 1
            log['real'] += (not is_olta)
            # belief
            acc = A['acc'][kind] + A['learn_per_day'] * day + (0 if hedefli else A['talk_bonus'])
            if kind == 'tanidik':
                log['asks'] += 1
                if rules.tanidik_free_sure or random.random() < A['ask_answer_v3']:
                    acc = 1.0
            if p.idx == 1 and kind == 'clear' and nermin_used < rules.nermin_daily_cap:  # Nermin, phone cards
                acc = 1.0
                nermin_used += 1
            believe_olta = is_olta if random.random() < min(acc, 0.99) else (not is_olta)
            log['firstguess_right'] += (believe_olta == is_olta)
            if kind == 'tanidik':
                log['tan_total'] += 1
            if believe_olta == is_olta:
                if rules.guess_reward == 'zaman':
                    p.tomorrow += 1
                    log['remember'] += 1
                else:
                    p.words += 1
            # decision
            unsure = kind in ('fuzzy', 'gizli') and not (kind == 'tanidik')
            if strategy == 'allblock' or strategy == 'allblock_rush':
                action = 'block' if bildir_left > 0 else 'verify'
            elif strategy == 'allact':
                action = 'act'
            elif strategy == 'allverify':
                action = 'verify'
            else:
                if unsure and p.tomorrow > -1:
                    action = 'verify'
                elif believe_olta:
                    action = 'block' if bildir_left > 0 else 'verify'
                else:
                    action = 'act'
            if kind == 'gizli' and action == 'verify':
                pass
            # resolve
            if action == 'block':
                bildir_left -= 1
                log['blocked'] += 1
                if is_olta:
                    endeks = min(12, endeks + 1)
                else:
                    log['false_block'] += 1
                    endeks -= rules.false_block_penalty
            elif action == 'verify':
                log['verify'] += 1
                log['remember'] += 1
                p.tomorrow -= 1
                if not is_olta:
                    if rules.real_reward == 'gorev':
                        tasks += 1
                    else:
                        p.tomorrow += 1
            else:
                if is_olta:
                    log['olta_acted'] += 1
                    if kind == 'tanidik':
                        log['tan_wrong_act'] += 1
                    endeks -= rules.hedefli_penalty if hedefli else 1
                    acc_name = random.choice(['eposta', 'banka', 'sosyal'])
                    a = p.accounts[acc_name]
                    if not a['fallen']:
                        a['fallen'] = True
                        log['falls'] += 1
                        hijacked.append(p.idx)
                else:
                    if rules.real_reward == 'gorev':
                        tasks += 1
                    else:
                        p.tomorrow += 1
                        log['remember'] += 1
            log['endeks_min'] = min(log['endeks_min'], endeks)
            if endeks <= 0:
                log['lost'] = True
                break
        for p in ps:
            if received[p.idx] == 0:
                p.quiet += 1
                log['quiet_evenings'] += 1
            else:
                p.quiet = 0
        if log['lost']:
            break
        # ---------------- night
        for p, scan in [(p, sc) for sc in scans for p in ps]:
            if vulnerable(p, scan):
                p.accounts[scan[1]]['fallen'] = True
                log['falls'] += 1
                hijacked.append(p.idx)
        fallen = sum(a['fallen'] for p in ps for a in p.accounts.values())
        endeks -= fallen + rules.city_drift
        log['endeks_min'] = min(log['endeks_min'], endeks)
        if endeks <= 0:
            log['lost'] = True
            break
    win = (not log['lost']) and tasks >= target_tasks
    log.update(win=win, tasks=tasks, endeks=endeks, days_played=day + 1)
    return log


def run(rules, strategy, games=4000, n=4, sharer=True):
    out = [play(rules, strategy, n=n, seed=s, sharer=sharer) for s in range(games)]
    agg = {k: mean(o[k] for o in out) for k in ('msgs', 'hedefli', 'verify', 'asks', 'olta_acted', 'false_block',
                                                'blocked', 'real', 'modifiers', 'help_bonus', 'falls', 'quiet_evenings',
                                                'tasks', 'endeks', 'firstguess_right', 'mem_wrong', 'days_played', 'tan_total', 'tan_wrong_act', 'remember')}
    agg['win'] = mean(o['win'] for o in out)
    agg['lost_index'] = mean(o['lost'] for o in out)
    per = [mean(o['msg_per_player'][k] for o in out) for k in range(n)]
    agg['msg_per_player'] = per
    agg['zero_msg_player_share'] = mean(any(x == 0 for x in o['msg_per_player']) for o in out)
    return agg


def minutes(agg, first_game=True, players=4, days=5):
    """Table time model (minutes). Per message: build 15 s, read 10 s, closed guess 5 s, talk 30 s (personal: 20 s),
    lens and result 15 s; Dogrula or asking +20 s. Daytime: 4 min first game, 2.5 min later; morning and night 1 min each."""
    msg = agg['msgs']
    talk = (msg - agg['hedefli']) * 30 + agg['hedefli'] * 20
    sec = msg * (15 + 10 + 5 + 15) + talk + (agg['verify'] + agg['asks']) * 20
    dayt = (4 if first_game else 2.5) + 2
    return round(sec / 60 + agg['days_played'] * dayt + 8)  # + 8 min setup


def calibrate(rules, strategy='smart', games=1500, goal=0.70):
    import dataclasses
    tasks = sorted(play(rules, strategy, seed=10_000 + s)['tasks'] for s in range(games))
    lost = [play(rules, strategy, seed=10_000 + s)['lost'] for s in range(games)]
    for t in range(10, 60):
        r = dataclasses.replace(rules, target_tasks=t)
        w = mean(play(r, strategy, seed=20_000 + s)['win'] for s in range(600))
        if w < goal:
            return t - 1
    return 60


if __name__ == '__main__':
    import json, sys
    res = {}
    import dataclasses
    KARTLI = dataclasses.replace(V3, truth='deck', name='v0.3-kartlar') if KARTLAR else V3
    for rules in (KARTLI,):
        for strat in ('smart', 'allblock', 'allblock_rush', 'allact', 'allverify', 'rush', 'swap'):
            a = run(rules, strat, games=3000)
            res[f'{rules.name}|{strat}'] = a
            print(rules.name, strat, 'win', round(a['win'], 3), 'lostIdx', round(a['lost_index'], 3), 'tasks', round(a['tasks'], 1),
                  'endeks', round(a['endeks'], 1), 'msgs', round(a['msgs'], 1), 'falseblock', round(a['false_block'], 1),
                  'help', round(a['help_bonus'], 1), 'min', minutes(a), 'perplayer', [round(x, 1) for x in a['msg_per_player']],
                  'zero', round(a['zero_msg_player_share'], 3), 'memwrong', round(a['mem_wrong'], 1))
    json.dump(res, open('sonuclar.json', 'w'), indent=1)
