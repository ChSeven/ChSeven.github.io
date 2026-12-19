// One place to edit the facts for every page.
window.CZN = {
  next: { id: "tuffman", title: "Tuffman Half Marathon", place: "Bengaluru", date: "2027-02-07", label: "7 February 2027", dist: "21.1 km" },
  shoes: { name: "Nike Winflo 11", km: 378.9 },   // from Strava gear
  // story: add paragraphs as strings, e.g. ["The hills were hard."]
  events: [
    { id: "airforce", sky: "air", nav: "Air Force Day", mode: "ride", km: 10.565, date: "8 Oct", short: "10.56 km",
      title: "Indian Air Force Day Challenge", meta: "8 October 2026, virtual ride",
      quote: "Touch the sky with glory ✈️🪽", story: [],
      stats: [["10.56 km","Distance"],["20:38","Moving time"],["30.7 km/h","Average speed"],["45.9 km/h","Top speed"],["29 m","Elevation gain"],["62 rpm","Cadence"]],
      photos: [] },
    { id: "namma", sky: "dawn", nav: "Namma Run", mode: "run", km: 10.035, date: "11 Oct", short: "10.03 km", cover: "NammaRun3.jpeg",
      title: "Network18 Namma Run 10K", meta: "11 October 2026, NICE Road, Bengaluru",
      quote: "Scenic Rolling Hill Run at Nice Road 🛣️⛰️", story: [],
      stats: [["10.03 km","Distance"],["1:06:18","Moving time"],["1:12:24","Elapsed time"],["1:12:07","Best 10K"],["114 m","Elevation gain"],["146 spm","Cadence"]],
      unit: "Km", splits: ["5:55","8:41","7:58","6:14","7:05","7:21","7:30","7:45","6:46","6:56"],
      photos: [["NammaRun1.jpeg","Medals on at the finish"],["NammaRun2.jpeg","Under the giant finisher medals"],["NammaRun3.jpeg","Bib 10084, finisher"]],
      video: "NammaRunFireWorks.mp4" },
    { id: "midnight", sky: "night", nav: "Midnight", mode: "run", km: 10.479, date: "5 Dec", short: "10.47 km", cover: "BMM1.jpeg",
      title: "Bharat Midnight Marathon 10K", meta: "5 December 2026, KTPO, Whitefield",
      quote: "New PR set and 4peat also achieved 😊🏅🙏", story: [],
      stats: [["10.47 km","Distance"],["1:10:21","Moving time"],["1:10:35","Elapsed time"],["1:07:09","Best 10K"],["33 m","Elevation gain"],["153 spm","Cadence"]],
      unit: "Km", splits: ["5:58","6:42","6:22","6:46","6:44","6:51","7:04","6:58","6:58","6:51"],
      photos: [["BMM2.jpeg","In the crowd"],["BMM1.jpeg","Bib 12172 at the finisher wall"],["BMM3.jpeg","Done for the night"]] },
    { id: "backyard", sky: "trail", nav: "Backyard", mode: "run", km: 26.824, date: "12 Dec", short: "4 yards", cover: "backyard-summary-card.webp",
      title: "BigFoot Backyard Ultra", meta: "12 December 2026, a 6.706 km loop with a start every hour",
      quote: "Great BYU debut and ending this year on a high note :)", story: [],
      stats: [["4","Yards"],["26.8 km","Distance"],["3:27:21","Time on course"],["51:50","Average yard"]],
      unit: "Yard", splits: ["45:12","49:22","54:34","58:13"],
      photos: [["p9.jpeg","Waiting for the start"],["p1.jpeg","Fellow runners at the venue"],["p2.jpeg","Heading out on a loop"],["p8.jpeg","Off with the pack"],["p4.jpeg","Bib 409 on the trail"],["p5.jpeg","Fuel in hand"],["p6.jpeg","Through the trees"],["p7.jpeg","Still smiling"]] }
  ]
};
window.CZN.daysToNext = () => Math.ceil((new Date(window.CZN.next.date + "T06:00:00") - Date.now()) / 864e5);
