import { ROMANS_CHAPTER_NOTES } from './romansStudyNotes';

/**
 * Romans life group: one chapter a week.
 *
 * Week 1 is the week of Sunday, November 29, 2026 in America/Los_Angeles
 * (Romans 1). Each following Sunday opens the next chapter, through Romans 16.
 * Dates are civil calendar days in that time zone, so a Sunday-morning start
 * does not depend on UTC or daylight saving.
 */

export const ROMANS_LIFEGROUP_SERIES = 'Romans';
export const ROMANS_LIFEGROUP_START = '2026-11-29';
export const ROMANS_LIFEGROUP_TZ = 'America/Los_Angeles';
export const ROMANS_LIFEGROUP_CHAPTERS = 16;
/** Enduring Word commentary for one Romans chapter. Chapters 1 through 16 are published. */
export function guzikRomansChapterUrl(chapter) {
  const n = Math.min(ROMANS_LIFEGROUP_CHAPTERS, Math.max(1, Number(chapter) || 1));
  return `https://enduringword.com/bible-commentary/romans-${n}/`;
}

export function civilDateInTimeZone(date, timeZone = ROMANS_LIFEGROUP_TZ) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const get = (type) => parts.find((p) => p.type === type)?.value;
  const year = get('year');
  const month = get('month');
  const day = get('day');
  if (!year || !month || !day) return ROMANS_LIFEGROUP_START;
  return `${year}-${month}-${day}`;
}

function daysBetween(isoA, isoB) {
  const [ay, am, ad] = isoA.split('-').map(Number);
  const [by, bm, bd] = isoB.split('-').map(Number);
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86400000);
}

function addDays(iso, days) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + days);
  const year = dt.getUTCFullYear();
  const month = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const day = String(dt.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatCivil(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

/** Romans chapter for a calendar week. Before the start, chapter 1. After chapter 16, stay on 16. */
export function romansChapterForDate(date = new Date()) {
  const today = civilDateInTimeZone(date);
  const weekIndex = Math.floor(daysBetween(ROMANS_LIFEGROUP_START, today) / 7);
  if (weekIndex < 0) return 1;
  return Math.min(ROMANS_LIFEGROUP_CHAPTERS, weekIndex + 1);
}

/** Inclusive Sunday-Saturday window for a Romans chapter in this series. */
export function romansChapterWindow(chapter) {
  const safe = Math.min(ROMANS_LIFEGROUP_CHAPTERS, Math.max(1, Number(chapter) || 1));
  const start = addDays(ROMANS_LIFEGROUP_START, (safe - 1) * 7);
  const end = addDays(start, 6);
  return {
    chapter: safe,
    start,
    end,
    label: `${formatCivil(start)} through ${formatCivil(end)}`,
  };
}

/**
 * Which Romans chapter is current, and whether today falls inside its week.
 * status: 'before' | 'this-week' | 'after'
 */
export function describeRomansWeek(date = new Date()) {
  const chapter = romansChapterForDate(date);
  const window = romansChapterWindow(chapter);
  const today = civilDateInTimeZone(date);
  let status = 'this-week';
  if (today < window.start) status = 'before';
  else if (today > window.end) status = 'after';
  // Saturday in Los Angeles is still the day before the Sunday meeting.
  // Treat that eve as this week's chapter so the group opens on it.
  const daysUntil = daysBetween(today, window.start);
  const displayAsCurrent = status === 'this-week' || (status === 'before' && daysUntil >= 0 && daysUntil <= 1);
  return { ...window, status, displayAsCurrent };
}

const CHAPTERS = [
  {
    chapter: 1,
    title: 'Not Ashamed of the Gospel',
    blurb:
      'Paul writes to a church he has not yet visited. He is eager to preach the gospel in Rome: God’s power for salvation, and the righteousness that comes by faith.',
    scriptureFocus: [
      { ref: 'Romans 1', note: 'Read the whole chapter together' },
      { ref: 'Romans 1:16-17', note: 'The gospel reveals God’s righteousness' },
      { ref: 'Romans 1:18-23', note: 'People exchange the glory of God' },
    ],
    bigIdea:
      'The gospel is God’s power to save everyone who believes. Paul is not ashamed of it, even as he names the human refusal to honor God.',
    icebreaker:
      'When did you first hear the word “gospel” used in a way that stuck with you? What did you think it meant?',
    questions: [
      {
        prompt:
          'Paul thanks God for the Romans and longs to see them. What does that opening tell you about how he wants this letter to be received?',
        followUp: 'How do you hope this group will listen to one another over the next sixteen weeks?',
      },
      {
        prompt:
          'He says he is not ashamed of the gospel, because it is God’s power for salvation to everyone who believes. Where does that good news feel easy to own, and where does it feel costly?',
        followUp: 'Who in your life still needs to hear that this promise is for them too?',
      },
      {
        prompt:
          '“The righteous will live by faith.” What would it look like for faith to shape an ordinary day this week, beyond agreeing with a doctrine?',
        followUp: 'Where are you trying to live by effort, image, or worry instead?',
      },
      {
        prompt:
          'The chapter describes people who know something of God and still trade his glory for lesser things. Where do you see that trade in the culture around you, or in your own heart?',
        followUp: 'What is one created thing you are tempted to ask for more than it can give?',
      },
    ],
    closingPrayer:
      'Father, thank you for a gospel you are not ashamed to give. Make us unashamed to trust it, honest about the ways we exchange your glory, and eager to walk by faith together. Through Jesus Christ our Lord. Amen.',
  },
  {
    chapter: 2,
    title: 'God Shows No Partiality',
    blurb:
      'Paul turns to the person who agrees that sin is serious, then excuses himself. God’s judgment is true, and it does not play favorites.',
    scriptureFocus: [
      { ref: 'Romans 2', note: 'Read the whole chapter together' },
      { ref: 'Romans 2:1-11', note: 'Judgment according to truth' },
      { ref: 'Romans 2:17-29', note: 'A heart kept for God' },
    ],
    bigIdea:
      'Religious advantage cannot hide a hard heart. God judges Jew and Gentile with the same justice, and he looks for obedience that comes from the inside.',
    icebreaker:
      'Have you ever caught yourself criticizing someone for a fault you also carry? What did that moment show you?',
    questions: [
      {
        prompt:
          'Paul says that in judging another person you condemn yourself. Why is moral clarity about other people’s sin such a dangerous comfort?',
        followUp: 'Where might this group need gentleness as well as honesty?',
      },
      {
        prompt:
          'God’s kindness is meant to lead people to repentance. How have you experienced kindness that opened you up, rather than shame that shut you down?',
        followUp: 'Who needs that kind of kindness from you this week?',
      },
      {
        prompt:
          'There is no partiality with God. How does that both comfort and unsettle you when you think about your background, church habits, or reputation?',
        followUp: 'What privilege are you tempted to treat as if it were righteousness?',
      },
      {
        prompt:
          'Paul says the real mark of belonging is a heart the Spirit has changed. What outward practice is good, and still not a substitute for that inward work?',
        followUp: 'What would repentance look like in one concrete habit this week?',
      },
    ],
    closingPrayer:
      'Righteous God, you show no partiality. Keep us from judging others while excusing ourselves. Let your kindness lead us to repentance, and make our hearts true. Through Jesus. Amen.',
  },
  {
    chapter: 3,
    title: 'The Righteousness of God',
    blurb:
      'Paul brings every person, religious or not, to the same place: no one is righteous. Then he announces a righteousness God gives through faith in Jesus.',
    scriptureFocus: [
      { ref: 'Romans 3', note: 'Read the whole chapter together' },
      { ref: 'Romans 3:9-20', note: 'No one is righteous' },
      { ref: 'Romans 3:21-26', note: 'Justified by grace through faith' },
    ],
    bigIdea:
      'The law shows our need. The gospel meets it: God is righteous, and he justifies sinners through the faithfulness of Jesus Christ.',
    icebreaker:
      'What is a standard you have tried hard to meet? What did it feel like to fall short of it?',
    questions: [
      {
        prompt:
          'Paul says both Jews and Gentiles are under sin. Why does the gospel require that shared diagnosis before it offers a shared rescue?',
        followUp: 'Where do you still sort people into “basically fine” and “really lost”?',
      },
      {
        prompt:
          '“No one seeks for God” is a hard line. How does it challenge the idea that faith begins with us being spiritually impressive?',
        followUp: 'How does it also become good news for someone who feels too far gone?',
      },
      {
        prompt:
          'God presents Jesus as the place where justice and mercy meet. In your own words, what did the cross accomplish that our effort could not?',
        followUp: 'Read Romans 3:23-26 slowly. Which phrase do you most need to hear again?',
      },
      {
        prompt:
          'If boasting is excluded, what changes in the way this group talks about growth, failure, and the Christian life?',
        followUp: 'Where can you practice receiving grace out loud this week?',
      },
    ],
    closingPrayer:
      'God of mercy, we have all sinned and we cannot clear our own names. Thank you for Jesus, whose blood makes righteousness a gift. Teach us to boast only in him. Amen.',
  },
  {
    chapter: 4,
    title: 'Abraham Believed God',
    blurb:
      'Paul looks back to Abraham and David. They were counted righteous by faith, before circumcision and before the law, so the promise can reach every believer.',
    scriptureFocus: [
      { ref: 'Romans 4', note: 'Read the whole chapter together' },
      { ref: 'Romans 4:1-8', note: 'Faith is counted as righteousness' },
      { ref: 'Romans 4:18-25', note: 'Abraham hoped against hope' },
    ],
    bigIdea:
      'Righteousness is credited to those who trust God’s promise, the same way it was credited to Abraham. Wages are earned. This gift is received.',
    icebreaker:
      'Tell about a promise someone kept that changed how safe you felt with them.',
    questions: [
      {
        prompt:
          'Paul contrasts a wage you earn with a gift you are given. Where are you still trying to put God in your debt?',
        followUp: 'What would it mean to receive, rather than negotiate, his favor this week?',
      },
      {
        prompt:
          'David speaks of sins covered and not counted. Why is forgiveness more than God deciding to look the other way?',
        followUp: 'Is there a failure you keep recounting as if it were still on the ledger?',
      },
      {
        prompt:
          'Abraham was counted righteous before he was circumcised. Why does Paul care so much about the order of those events?',
        followUp: 'Who might feel outside the promise if we treat our own customs as the entrance?',
      },
      {
        prompt:
          'Abraham believed the God who gives life to the dead. Where do you need that kind of trust over a situation that looks finished?',
        followUp: 'How does Jesus’ resurrection give you grounds for that trust?',
      },
    ],
    closingPrayer:
      'God who gives life to the dead, give us Abraham’s faith. Count us righteous in Christ, and teach us to trust your promise when we cannot see the outcome. Amen.',
  },
  {
    chapter: 5,
    title: 'Peace with God',
    blurb:
      'Justification opens into peace, hope, and even joy in suffering. Paul then sets Adam and Christ side by side: one trespass brought death, one act of obedience brings life.',
    scriptureFocus: [
      { ref: 'Romans 5', note: 'Read the whole chapter together' },
      { ref: 'Romans 5:1-5', note: 'Peace, hope, and the Spirit' },
      { ref: 'Romans 5:6-11', note: 'Loved while we were still sinners' },
      { ref: 'Romans 5:12-21', note: 'Adam and Christ' },
    ],
    bigIdea:
      'We have peace with God through Jesus. Where sin increased, grace increased all the more, and Christ’s obedience overturns Adam’s ruin.',
    icebreaker:
      'When have you felt at peace with someone after a real break? What made the peace feel solid?',
    questions: [
      {
        prompt:
          '“We have peace with God.” How is that different from a calm mood or a quiet week?',
        followUp: 'Where do you most need to stand in that peace right now?',
      },
      {
        prompt:
          'Paul says suffering can produce endurance, character, and hope. How have you seen that chain, or where has suffering not yet turned into hope?',
        followUp: 'How can this group stay with someone who is still in the middle of the chain?',
      },
      {
        prompt:
          'Christ died for us while we were still weak, ungodly, and hostile. What does that timing tell you about the love of God?',
        followUp: 'Who are you tempted to love only after they improve?',
      },
      {
        prompt:
          'In Adam, sin and death spread to all. In Christ, grace and life spread to all who receive the gift. How does that pair of stories help you understand your own story?',
        followUp: 'Which reign do you want to practice living under this week: grace, or the old mastery of sin?',
      },
    ],
    closingPrayer:
      'Lord Jesus, you are the greater Adam. Thank you for peace with God, for love that met us while we were still sinners, and for grace that outruns our sin. Keep us standing in hope. Amen.',
  },
  {
    chapter: 6,
    title: 'Alive to God',
    blurb:
      'If grace abounds, should we keep sinning? Paul answers with baptism: we died with Christ and now walk in newness of life. Sin is no longer our master.',
    scriptureFocus: [
      { ref: 'Romans 6', note: 'Read the whole chapter together' },
      { ref: 'Romans 6:1-11', note: 'Buried and raised with Christ' },
      { ref: 'Romans 6:12-14', note: 'Do not let sin reign' },
      { ref: 'Romans 6:20-23', note: 'The wages of sin, the gift of God' },
    ],
    bigIdea:
      'Union with Christ changes our allegiance. We are dead to sin and alive to God, so we present ourselves to him as people who have been freed.',
    icebreaker:
      'What is something you used to think you could not live without, and then found you could?',
    questions: [
      {
        prompt:
          'Why is “we should sin so grace can multiply” a misunderstanding of grace, not a clever use of it?',
        followUp: 'Where have you treated forgiveness as permission?',
      },
      {
        prompt:
          'Baptism pictures a death and a resurrection. What old loyalty do you need to reckon as dead with Christ?',
        followUp: 'What newness of life would you like this group to notice growing in you?',
      },
      {
        prompt:
          'Paul says do not present your members to sin as weapons of unrighteousness. Which part of ordinary life (speech, time, body, money, attention) most needs to be offered to God instead?',
        followUp: 'What is one specific offering you can make this week?',
      },
      {
        prompt:
          'The wages of sin is death, and the free gift of God is eternal life. How does calling one a wage and the other a gift keep the gospel clear?',
        followUp: 'Who could you thank this week for pointing you toward the gift?',
      },
    ],
    closingPrayer:
      'Living Christ, we were buried with you and raised with you. Train us to count ourselves dead to sin and alive to God. Take the parts of us we keep handing back to the old master. Amen.',
  },
  {
    chapter: 7,
    title: 'The Law and the Struggle',
    blurb:
      'The law is holy, but it cannot make a person new. Paul describes a painful split: the desire to do good, and another law at work in him. The chapter ends with a cry for rescue.',
    scriptureFocus: [
      { ref: 'Romans 7', note: 'Read the whole chapter together' },
      { ref: 'Romans 7:4-6', note: 'Dead to the law, alive to bear fruit' },
      { ref: 'Romans 7:7-12', note: 'The law is holy' },
      { ref: 'Romans 7:15-25', note: 'Who will deliver me?' },
    ],
    bigIdea:
      'The law exposes sin and cannot be our savior. Deliverance comes through Jesus Christ, so that we serve in the new way of the Spirit.',
    icebreaker:
      'When have you known the right thing and still done something else? You do not have to share the details. What did that gap feel like?',
    questions: [
      {
        prompt:
          'Paul says we died to the law so we could belong to Christ and bear fruit for God. Why is “trying harder at the rules” a thin description of the Christian life?',
        followUp: 'What fruit would you love the Spirit to grow that effort alone has not produced?',
      },
      {
        prompt:
          'The law is holy, and sin used it as an opportunity. How can a good command stir rebellion in us?',
        followUp: 'Is there a command you have treated as a suggestion, or as a way to prove yourself?',
      },
      {
        prompt:
          '“I do not do the good I want.” How honestly can you say those words, and what keeps people from admitting them in church?',
        followUp: 'How can this group be a safe place for that kind of honesty?',
      },
      {
        prompt:
          'The chapter turns from “wretched man that I am” to thanks toward God through Jesus. What would it mean to bring your inner battle to him instead of hiding it or managing it alone?',
        followUp: 'Pray briefly for one another where the battle is real.',
      },
    ],
    closingPrayer:
      'Lord Jesus, you are the one who delivers us. Thank you that the law can diagnose us and that you can save us. Meet us in the struggle, and lead us into the new way of the Spirit. Amen.',
  },
  {
    chapter: 8,
    title: 'Life in the Spirit',
    blurb:
      'There is now no condemnation. The Spirit gives life, adoption, and help in weakness. Nothing in creation can separate God’s people from his love in Christ.',
    scriptureFocus: [
      { ref: 'Romans 8', note: 'Read the whole chapter together' },
      { ref: 'Romans 8:1-4', note: 'No condemnation' },
      { ref: 'Romans 8:14-17', note: 'Children and heirs' },
      { ref: 'Romans 8:26-30', note: 'The Spirit helps, God works' },
      { ref: 'Romans 8:31-39', note: 'Nothing can separate us' },
    ],
    bigIdea:
      'The Spirit applies what Christ accomplished. God’s children live without condemnation, groan with hope, and rest in a love that suffering cannot break.',
    icebreaker:
      'What is a sentence you wish you could believe all the way down, not only on paper?',
    questions: [
      {
        prompt:
          '“There is therefore now no condemnation.” What accusation still speaks louder than that sentence in your life?',
        followUp: 'Say the sentence to one another, using each other’s names.',
      },
      {
        prompt:
          'Paul contrasts a mind set on the flesh with a mind set on the Spirit. What currently sets the tone of your thoughts, and what would it mean to set your mind on the things of the Spirit this week?',
        followUp: 'Name one practice (Scripture, prayer, a walk, a conversation) that helps you do that.',
      },
      {
        prompt:
          'The Spirit teaches us to cry, “Abba, Father.” How does adoption change the way you approach God when you have failed?',
        followUp: 'Where do you still relate to God more as a probation officer than as a Father?',
      },
      {
        prompt:
          'Paul lists hardship, powers, and even death, and says none of them can separate us from the love of God in Christ. Which item on that list feels most threatening to you right now?',
        followUp: 'How can the group carry that fear with you in prayer?',
      },
    ],
    closingPrayer:
      'Abba, Father, there is no condemnation for us in Christ. Pour out your Spirit, help us in our weakness, and convince us that nothing can separate us from your love. Amen.',
  },
  {
    chapter: 9,
    title: 'God’s Mercy and Israel',
    blurb:
      'Paul’s joy in chapter 8 turns to anguish. He loves his own people, and he wrestles with how God’s promise to Israel stands while many have not believed the gospel.',
    scriptureFocus: [
      { ref: 'Romans 9', note: 'Read the whole chapter together' },
      { ref: 'Romans 9:1-5', note: 'Paul’s sorrow and Israel’s gifts' },
      { ref: 'Romans 9:6-18', note: 'The promise stands by mercy' },
      { ref: 'Romans 9:30-33', note: 'A stone of stumbling' },
    ],
    bigIdea:
      'God’s word has not failed. He saves by mercy, and Israel’s story is part of how he reveals both his justice and his compassion.',
    icebreaker:
      'Who is someone from your own family or people whose unbelief, or faith, has shaped how you pray?',
    questions: [
      {
        prompt:
          'Paul would accept great sorrow if it meant his kinsmen knew Christ. What does that kind of love look like without becoming pressure or despair?',
        followUp: 'Who are you still unwilling to give up on?',
      },
      {
        prompt:
          '“It is not as though the word of God has failed.” When have God’s promises looked delayed or doubtful to you?',
        followUp: 'Which promise do you need to hold onto while you wait?',
      },
      {
        prompt:
          'Paul says mercy, not human willing or running, is the ground of God’s choice. How does that humble you, and how does it steady you?',
        followUp: 'Where are you tempted to explain God’s grace as something you set in motion?',
      },
      {
        prompt:
          'Many pursued a law of righteousness and stumbled over Christ. How can religious effort miss the very person God has given?',
        followUp: 'Where might this group be stumbling over Jesus by preferring a system we can control?',
      },
    ],
    closingPrayer:
      'Merciful God, your word has not failed. Give us Paul’s love for people who do not yet believe, and a humble trust in mercy we did not earn. Keep us from stumbling over Christ. Amen.',
  },
  {
    chapter: 10,
    title: 'The Word Is Near',
    blurb:
      'Paul keeps praying for Israel. Righteousness is not a height we climb. The word is near: confess Jesus as Lord, believe God raised him, and call on his name.',
    scriptureFocus: [
      { ref: 'Romans 10', note: 'Read the whole chapter together' },
      { ref: 'Romans 10:1-4', note: 'Christ is the end of the law for righteousness' },
      { ref: 'Romans 10:8-13', note: 'Confess and believe' },
      { ref: 'Romans 10:14-17', note: 'Faith comes by hearing' },
    ],
    bigIdea:
      'Salvation is near and open. Everyone who calls on the name of the Lord will be saved, and faith comes from hearing the word of Christ.',
    icebreaker:
      'What is a message you believed because someone you trusted said it out loud to you?',
    questions: [
      {
        prompt:
          'Paul says they have zeal for God, and that zeal is not according to knowledge. How can sincerity still miss the gospel?',
        followUp: 'Where do you need knowledge, and where do you need your zeal warmed up again?',
      },
      {
        prompt:
          'Christ is the end of the law for righteousness to everyone who believes. What burden lifts if you do not have to establish your own righteousness?',
        followUp: 'What would you stop performing if you really trusted that?',
      },
      {
        prompt:
          'If you confess with your mouth that Jesus is Lord and believe in your heart that God raised him, you are saved. Why do both the mouth and the heart matter?',
        followUp: 'Is there a confession you have kept private that needs a voice?',
      },
      {
        prompt:
          'People cannot hear without a preacher, and faith comes by hearing. Who is God putting in your path as someone who needs the word of Christ?',
        followUp: 'How can this group send and support that kind of speaking, including around a table?',
      },
    ],
    closingPrayer:
      'Lord Jesus, the word is near us. Give us faith to believe and courage to confess you. Send us with the message, and let many call on your name and be saved. Amen.',
  },
  {
    chapter: 11,
    title: 'Grafted by Mercy',
    blurb:
      'God has not rejected his people. A remnant remains, Gentiles are grafted in, and Paul warns the church not to boast over the branches. Mercy is the whole story.',
    scriptureFocus: [
      { ref: 'Romans 11', note: 'Read the whole chapter together' },
      { ref: 'Romans 11:1-6', note: 'A remnant by grace' },
      { ref: 'Romans 11:17-24', note: 'Wild branches grafted in' },
      { ref: 'Romans 11:33-36', note: 'From him and through him and to him' },
    ],
    bigIdea:
      'Gentile believers stand by faith in a story God began with Israel. There is no room to boast. The wisdom of God ends in worship.',
    icebreaker:
      'Have you ever been welcomed into a family, team, or church that was already there before you? What helped you receive that welcome well?',
    questions: [
      {
        prompt:
          'Paul himself is evidence that God has not rejected Israel. Why does the existence of a remnant matter for how we read the rest of the Bible?',
        followUp: 'How should this shape the way we speak about the Jewish people?',
      },
      {
        prompt:
          'Wild branches are grafted in and share the root. What does that image say about your place in God’s people?',
        followUp: 'Where might pride sneak in, as if the root depended on the new branches?',
      },
      {
        prompt:
          'Paul says do not become proud, but stand in awe. What kind of humility fits people who were included by mercy?',
        followUp: 'How could that humility show up in the way this group treats outsiders?',
      },
      {
        prompt:
          'The chapter ends in praise, not a diagram. Which part of God’s plan in Romans 9 through 11 leads you to worship, even where you still have questions?',
        followUp: 'Read Romans 11:33-36 aloud as the group’s response.',
      },
    ],
    closingPrayer:
      'Oh the depth of your wisdom. All things are from you, through you, and to you. Keep us from boasting, graft our hearts into awe, and receive our praise through Jesus Christ. Amen.',
  },
  {
    chapter: 12,
    title: 'A Living Sacrifice',
    blurb:
      'Doctrine turns into a way of life. In view of God’s mercy, the church offers her bodies, renews her mind, uses her gifts, and loves without pretending.',
    scriptureFocus: [
      { ref: 'Romans 12', note: 'Read the whole chapter together' },
      { ref: 'Romans 12:1-2', note: 'Bodies offered, minds renewed' },
      { ref: 'Romans 12:3-8', note: 'One body, many gifts' },
      { ref: 'Romans 12:9-21', note: 'Let love be genuine' },
    ],
    bigIdea:
      'Mercy comes first, then a whole life offered to God. Christian worship includes a renewed mind, humble service, and love that answers evil with good.',
    icebreaker:
      'What is one ordinary part of your week (a commute, a meal, a shift at work) that you rarely think of as worship?',
    questions: [
      {
        prompt:
          'Paul begs them “by the mercies of God.” Why does he ground this ethical chapter in mercy rather than in pressure?',
        followUp: 'Which mercy from Romans 1 through 11 do you most need in view this week?',
      },
      {
        prompt:
          'A living sacrifice stays on the altar on purpose. Where are you tempted to crawl back off and conform to this age?',
        followUp: 'What would a renewed mind change about one decision in front of you?',
      },
      {
        prompt:
          'Gifts differ, and each one matters in one body. Which gift in this chapter do you recognize in someone else in the room?',
        followUp: 'Tell that person. How can the group make room for that gift?',
      },
      {
        prompt:
          'Bless those who persecute you. Repay no one evil for evil. Where is that command asking something costly of you right now?',
        followUp: 'What good can you choose in that relationship this week, without pretending the hurt was small?',
      },
    ],
    closingPrayer:
      'Merciful God, we offer you our bodies as a living sacrifice. Renew our minds, knit us into one body, and teach us a love that is genuine. Do not let us be overcome by evil. Amen.',
  },
  {
    chapter: 13,
    title: 'Love and the Present Hour',
    blurb:
      'Paul speaks about governing authorities, about love as the fulfillment of the law, and about waking up because the day is near. The chapter ends with “put on the Lord Jesus Christ.”',
    scriptureFocus: [
      { ref: 'Romans 13', note: 'Read the whole chapter together' },
      { ref: 'Romans 13:1-7', note: 'Authority under God' },
      { ref: 'Romans 13:8-10', note: 'Love fulfills the law' },
      { ref: 'Romans 13:11-14', note: 'Put on the Lord Jesus Christ' },
    ],
    bigIdea:
      'Followers of Jesus live visibly in public: subject where God has placed authority, owing nothing but love, and dressed in Christ as the day approaches.',
    icebreaker:
      'What is a rule or authority you are grateful for, because it keeps people safe?',
    questions: [
      {
        prompt:
          'Paul says authorities are God’s servants for good. How do you hold that claim together with the fact that rulers can do real harm?',
        followUp: 'What does faithful presence look like when you disagree with those in power?',
      },
      {
        prompt:
          'Pay what you owe: taxes, respect, honor. Which of those is hardest for you, and why?',
        followUp: 'Is there a debt of honor you have been withholding from someone?',
      },
      {
        prompt:
          'The one who loves another has fulfilled the law. How does love go further than merely avoiding the obvious sins Paul lists?',
        followUp: 'Who is a neighbor you can love in a practical way before next week?',
      },
      {
        prompt:
          'The night is far gone and the day is at hand. What would you lay aside if you lived as someone who expects Jesus’ appearing?',
        followUp: 'What does it mean, in your actual week, to put on the Lord Jesus Christ?',
      },
    ],
    closingPrayer:
      'Lord Jesus, the day is near. Teach us to live honorably, to owe nothing but love, and to put you on in public and in private. Make our conduct a witness to your coming kingdom. Amen.',
  },
  {
    chapter: 14,
    title: 'Welcome One Another',
    blurb:
      'The church in Rome disagrees about food and holy days. Paul tells the strong and the weak to stop despising and judging. Each person lives and dies to the Lord.',
    scriptureFocus: [
      { ref: 'Romans 14', note: 'Read the whole chapter together' },
      { ref: 'Romans 14:1-4', note: 'Welcome the one who is weak in faith' },
      { ref: 'Romans 14:7-9', note: 'We belong to the Lord' },
      { ref: 'Romans 14:13-19', note: 'Pursue peace and mutual upbuilding' },
    ],
    bigIdea:
      'Disputable matters are real, and they are not the center. The kingdom of God is righteousness, peace, and joy in the Holy Spirit. Welcome the sibling Jesus has welcomed.',
    icebreaker:
      'What is a preference you once thought was a spiritual requirement, and later realized was a preference?',
    questions: [
      {
        prompt:
          'Paul says welcome the person who is weak in faith, and do not quarrel over opinions. What opinions are dividing Christians you know right now?',
        followUp: 'Which of those belong in the “disputable” category, and which touch the gospel itself?',
      },
      {
        prompt:
          'Who are you to pass judgment on a servant of another? How does remembering that they stand or fall before their own master change your tone?',
        followUp: 'The Lord is able to make them stand. Who do you need to trust God with?',
      },
      {
        prompt:
          'Nothing is unclean in itself, yet it is wrong to make a brother or sister stumble. Where might your freedom be wounding someone else’s conscience?',
        followUp: 'What could you limit, gladly, for the sake of love?',
      },
      {
        prompt:
          'The kingdom is not food and drink. It is righteousness, peace, and joy in the Holy Spirit. What would this group chase if that sentence set our agenda?',
        followUp: 'Name one way to pursue peace and mutual upbuilding before you leave tonight.',
      },
    ],
    closingPrayer:
      'Lord of the church, we are yours. Teach us to welcome the people you have welcomed, to lay down contempt, and to pursue what builds up. Let your kingdom be visible among us in peace and joy. Amen.',
  },
  {
    chapter: 15,
    title: 'Hope for a Shared Mission',
    blurb:
      'The strong bear the weaknesses of the weak, following Christ, who did not please himself. Paul then tells his aim: to preach where Christ has not been named, and he asks the church to pray.',
    scriptureFocus: [
      { ref: 'Romans 15', note: 'Read the whole chapter together' },
      { ref: 'Romans 15:1-7', note: 'Please your neighbor for his good' },
      { ref: 'Romans 15:13', note: 'The God of hope' },
      { ref: 'Romans 15:20-33', note: 'Paul’s aim and his request for prayer' },
    ],
    bigIdea:
      'Hope grows when the church imitates Christ’s welcome and joins his mission. Scripture was written so that we might have hope.',
    icebreaker:
      'Who once carried a burden for you that you could not carry alone? What did their help cost them?',
    questions: [
      {
        prompt:
          'The strong are told to bear with the failings of the weak, and not to please themselves. How is that different from always giving in, or from always getting your way?',
        followUp: 'Where is Christ calling you to carry someone else’s load this month?',
      },
      {
        prompt:
          'Christ did not please himself. How does his endurance, and the Scriptures, become a source of hope for you?',
        followUp: 'Read Romans 15:13 as a blessing over the group.',
      },
      {
        prompt:
          'Paul wants the Gentiles to glorify God for his mercy, and he wants Jews and Gentiles to worship with one voice. What would “one voice” look like in a church as mixed as Rome, or as mixed as ours?',
        followUp: 'Where is our worship still narrower than the mercy of God?',
      },
      {
        prompt:
          'Paul asks them to strive together in prayer for his protection and for his ministry to be acceptable. What mission, near or far, should this group be praying for by name?',
        followUp: 'Agree on one person or place you will keep before God until you meet again.',
      },
    ],
    closingPrayer:
      'God of hope, fill us with joy and peace in believing, so that we abound in hope by the power of the Holy Spirit. Make us a people who bear with one another and who pray your gospel forward. Amen.',
  },
  {
    chapter: 16,
    title: 'Greetings and a Faithful Church',
    blurb:
      'Paul ends with names: Phoebe, Prisca and Aquila, a long list of coworkers, and a warning about people who cause division. The letter closes with praise to the God who strengthens his people.',
    scriptureFocus: [
      { ref: 'Romans 16', note: 'Read the whole chapter together' },
      { ref: 'Romans 16:1-16', note: 'A church with names and faces' },
      { ref: 'Romans 16:17-20', note: 'Watch those who divide' },
      { ref: 'Romans 16:25-27', note: 'Strengthened for the obedience of faith' },
    ],
    bigIdea:
      'The gospel creates a real community. Paul knows people’s names, honors their work, guards their unity, and commends them to the only wise God.',
    icebreaker:
      'Whose name would you put in a thank-you list for your faith, and what did they do?',
    questions: [
      {
        prompt:
          'Phoebe carries the letter, and Prisca and Aquila risked their necks. What does this chapter show you about the people who actually build a church?',
        followUp: 'Who in this group, or around it, deserves to be honored out loud tonight?',
      },
      {
        prompt:
          'Paul greets households, coworkers, and people he calls beloved. Why do names matter in a letter this full of doctrine?',
        followUp: 'How can we keep our life group from becoming ideas without faces?',
      },
      {
        prompt:
          'He warns them to watch people who cause divisions contrary to the teaching they learned. What is the difference between a hard conversation and a divisive spirit?',
        followUp: 'How should this group respond if smooth talk starts to pull people apart?',
      },
      {
        prompt:
          'The closing doxology says God is able to strengthen you according to the gospel, for the obedience of faith. Looking back over Romans, what obedience is faith asking of you now?',
        followUp: 'Share one way you want to keep walking now that the sixteen weeks are ending, and pray for that together.',
      },
    ],
    closingPrayer:
      'Only wise God, strengthen us according to the gospel and the preaching of Jesus Christ. Receive glory through the obedience of our faith. Keep this church in love, and bring us home together. Amen.',
  },
];

export function buildRomansLifegroupStudies() {
  return CHAPTERS.map((entry) => {
    const notes = ROMANS_CHAPTER_NOTES[entry.chapter] || {};
    const scriptureFocus = entry.scriptureFocus.map((item) => ({
      ...item,
      note: notes.scriptureNotes?.[item.ref] || item.note,
    }));
    if (notes.extraScripture) scriptureFocus.push(...notes.extraScripture);
    const questions = [...entry.questions, ...(notes.extraQuestions || [])];
    return {
      id: `romans-${entry.chapter}`,
      series: ROMANS_LIFEGROUP_SERIES,
      chapter: entry.chapter,
      title: entry.title,
      author: 'Paul',
      guideLabel: 'One chapter a week',
      blurb: entry.blurb,
      context: notes.context || null,
      flow: notes.flow || null,
      words: notes.words || null,
      scriptureFocus,
      bigIdea: entry.bigIdea,
      icebreaker: entry.icebreaker,
      questions: questions.map((q, i) => ({
        id: `q${i + 1}`,
        prompt: q.prompt,
        followUp: q.followUp,
      })),
      closingPrayer: entry.closingPrayer,
    };
  });
}

