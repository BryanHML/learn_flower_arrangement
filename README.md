# 可爱小猪猪花店 · Cute Little Piggy Flower Shop

A little place to play with flowers and learn real arranging skills, in your browser.

一个可以在浏览器里玩插花、学插花的小花店，支持中文和英文。

**[Open the app](https://bryanhml.github.io/learn_flower_arrangement/)**

![A lesson step in English: a fishbowl vase with two spots left to fill](screenshot.png)

## What you can do

- **Arrange** 22 kinds of flowers and greenery, and change their colour, size and angle.
- **Choose a vase** from 6 shapes or a hand-tied bunch, with 5 colour mixes.
- **Change the scene** behind it: 12 places, from a matcha alcove to a Melbourne laneway, or 8 plain walls.
- **Follow the seasons** along the year line. Tap a month to see what is in flower in Melbourne.
- **Learn a style** step by step: Round, Hand-tied, Asymmetrical or Ikebana.
- **Ask the coach** for feedback on height, balance and colour.
- **Look up a flower** to see its season, how long it lasts, how to care for it and whether it is safe for pets.
- **Keep your work** by saving it in the app or exporting it as a PNG picture.
- **Switch language** between English and Chinese at any time.

![The app in Chinese with the Misty hills scene](screenshot-chinese.png)

## Where the teaching comes from

The lessons draw on a college floristry textbook, university guides, a floristry school, magazines and a certified ikebana teacher. Sources are linked next to the steps in the app. This is for practice, not a qualification.

## Saved arrangements

Arrangements are saved in your own browser. They do not sync between devices, and clearing your browser data removes them.

## Run it locally

Download this repository and open `index.html`. There is nothing to install or build.

To run the checks you need [Node](https://nodejs.org):

```bash
for f in test/*.test.js; do node "$f" || break; done
```

## Files

| File | What it does |
| --- | --- |
| `index.html` | Page layout and dialogs |
| `styles.css` | All styling |
| `js/flowers.js` | Flower drawings, colours, seasons and care notes |
| `js/vases.js` | Vases and colour mixes |
| `js/scenes.js` | Scenes, plain walls and their page colours |
| `js/lessons.js` | Guided styles and their sources |
| `js/coach.js` | Feedback on an arrangement |
| `js/zh.js` | Chinese text |
| `js/i18n.js` | Language switching |
| `js/app.js` | Panels, dragging, editing, saving and export |
| `fonts/` | Hanken Grotesk, under the SIL Open Font License |
| `test/` | Checks for lessons, scenes and Chinese text |
