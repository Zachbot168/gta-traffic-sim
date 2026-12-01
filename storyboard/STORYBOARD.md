# Storyboard and script

Generated from `storyboard/shots.ts` by `npm run storyboard`. Edit the shot list, not this file.


## Hook (from 0:00)

| Shot | At | Secs | Narration | On screen | Tag |
|---|---|---|---|---|---|
| H-01 | 0:00 | 12 | If you've ever parked behind a building in GTA, sure the cops had lost you, and watched them drive straight to you anyway, you weren't imagining it. | Stick-figure scene: a car parks past a building, "lost them", and a police car drives straight to it. | My sim |
| H-02 | 0:12 | 12 | When GTA 6 came out, Rockstar's VP of Technology said it plainly. In the older games, the cops were always able to pinpoint the player's exact location. | Quote card with name, title and outlet. | Rockstar |
| H-03 | 0:24 | 14 | So how do you build police that actually have to look for you? And how do you fill a whole city with traffic for them to chase you through? | The same chase against police who only know what they see. They head for the question mark, not the car. | My sim |
| H-04 | 0:38 | 11 | That same engineer's name is on a patent about how game traffic works. It's public, and anyone can read it. So I did. | Patent details as a text card. | Patent |
| H-05 | 0:49 | 16 | I'm Zach, an ex NASA and Shopify engineer. I read it, rebuilt it as a little 2D city, added police, and ran more than nine thousand chases to see what changes when the cops have to search. | Stick figure waving, with a rocket for NASA and a shopping bag for Shopify. Then street level and a fast pull back to the whole city. | My sim |

## Loop 1: the city is mostly empty (from 1:05)

| Shot | At | Secs | Narration | On screen | Tag |
|---|---|---|---|---|---|
| L1-01 | 1:05 | 13 | Start with the traffic. Here's one car driving through my city. Busy streets, cars at every junction. How many cars would you guess the city is simulating right now? | Follow one car through busy streets. | My sim |
| L1-02 | 1:18 | 16 | The honest way to do it is to simulate every car on every street, all the time. For a map this size that's about seven thousand cars, almost all of them where nobody is looking. | Same drive, continuing. | My sim |
| L1-03 | 1:34 | 12 | The patent has a section on how games usually cheat here, and one line will sound familiar. Cars that fade out of existence as the player approaches. | Short patent quote as a card. | Patent |
| L1-04 | 1:46 | 10 | So let's zoom out. | The reveal. The camera pulls back from the car to the whole city. Hold in silence. | My sim |
| L1-05 | 1:56 | 12 | That's all of it. A bubble of traffic about 760 meters across, in a city five times that wide. Everything outside it is empty road. | Whole city. The bubble outline switches on, with a live count of cars. | My sim |
| L1-06 | 2:08 | 14 | Drive anywhere and the bubble comes with you. Cars get created just ahead of you and deleted just behind you. From the driver's seat, it looks like a full city. | Half zoom, following the car, so you can see traffic appear at the front edge and vanish at the back. | My sim |
| L1-07 | 2:22 | 11 | Now the game only has to get a few hundred cars right. Which raises the next question. What are those cars actually doing? | Push back in to street level. | My sim |

## Loop 2: most cars have nowhere to be (from 2:33)

| Shot | At | Secs | Narration | On screen | Tag |
|---|---|---|---|---|---|
| L2-01 | 2:33 | 13 | Strip the map down and the road is just dots joined by lines. A car sits on a dot and has one job, which is picking the next dot. | One block drawn as dots and lines, with one car. | My sim |
| L2-02 | 2:46 | 10 | The cheapest rule is to pick a random exit at every junction. No destination, no plan. The car just wanders. | Ten cars on the block, each taking random turns. | My sim |
| L2-03 | 2:56 | 12 | The patent calls this the conventional approach. And modders who documented GTA 5's driving functions found one that does exactly this. Drive around with no destination. | Two short lines, one from the patent, one from modder documentation. | Patent, Modders |
| L2-04 | 3:08 | 14 | It's cheap, and up close it looks fine. But look at the whole district. Traffic is spread evenly over every street. Real cities don't look like that. Real cities have main roads. | A whole district of wandering cars, evenly spread. | My sim |
| E1 | 3:22 | 31 | Here's that search on a tiny map. The numbers are how long each road is. Start at A. Each step, visit the cheapest dot you haven't visited yet, and write down the cost to reach its neighbors. When you reach B, trace back the way you came. My version also adds a straight line guess of the distance left, which keeps the search pointed at the goal. That's the A star part. | Explainer: a route search on a seven-dot map, one step at a time, with the running cost on every dot and the final route drawn thick. | My sim |
| L2-05 | 3:53 | 15 | The upgrade is to give each car a destination and let it search for a route. The search spreads out from the start, one dot at a time, until it reaches the goal. | A route search flooding out from A until it reaches B, with a counter. | My sim |
| L2-06 | 4:08 | 13 | Give every car a route and the picture changes. Traffic drains off the side streets and piles onto the main roads and highways. Same city, same number of cars. | Split screen. Left: wandering, evenly spread. Right: routed, piled onto main roads. | My sim |
| L2-07 | 4:21 | 15 | The problem is cost. The trip, corner to corner, checks about six thousand dots. A typical trip in this city is about two thousand. Now do that for every car, over and over. | One search flooding across the whole city, counter climbing. | My sim |

## Loop 3: the patent's main trick (from 4:36)

| Shot | At | Secs | Narration | On screen | Tag |
|---|---|---|---|---|---|
| L3-01 | 4:36 | 12 | So which of those dots actually matter? Most of them sit on a plain stretch of road where there's no decision to make. You just keep going. | The district as dots, zoomed in on a few blocks. | My sim |
| L3-02 | 4:48 | 12 | The only places a route can change are the forks. So the patent builds a second map with nothing but forks, and searches that instead. | Forks light up as plus signs. Pull back to see the whole fork map. | Patent |
| E2 | 5:00 | 22 | Building that fork map is simple. Take one road between two forks. Walk along it and add up the length of every piece. Then throw away the dots in the middle and keep a single link with the total. Six dots gone, and the road is exactly as long as it was. | Explainer: one road between two forks. The pieces are added up, the middle dots fade, and one link of the same length is left. | Patent |
| L3-03 | 5:22 | 10 | The patent's claim is that you get the same route while checking far fewer points. That's something I can test. | My city as two numbers: every point against forks only. | Patent, My sim |
| L3-04 | 5:32 | 14 | Same trip, both ways. The fine dots are the full search, about six thousand points. The big squares are the fork search, about seven hundred. And the route they find is identical. | Both searches on one trip across the city, with both counters. | My sim |
| L3-05 | 5:46 | 10 | Across 400 random trips, that came out to about eight and a half times less work. And every single route matched. | The headline number and the check. | My sim |
| L3-06 | 5:56 | 14 | You'd think the saving would grow as the city gets bigger. It doesn't. From a 36 intersection town to a 4,000 intersection city, it stays flat at about eight and a half. | Chart: the saving against city size. A flat line. | My sim |
| L3-07 | 6:10 | 10 | The saving depends on how many dots sit between forks, and that doesn't change with the size of the map. | Close on one road: a run of plain dots between two forks. | My sim |
| L3-08 | 6:20 | 12 | So routes are cheap and the city is mostly empty. But filling that bubble has a bug in it, and the patent describes that too. | Back to the bubble, slowly pushing in toward the highway. | My sim |

## Loop 4: the overpass bug (from 6:32)

| Shot | At | Secs | Narration | On screen | Tag |
|---|---|---|---|---|---|
| L4-01 | 6:32 | 15 | How does the bubble decide where to put a new car? Every road has a target for how busy it should be. Before adding a car, the game counts the cars already nearby. | The bubble sitting over the elevated highway, no marks yet. | Patent |
| E3 | 6:47 | 21 | Here's the counting, on one road. This road wants four cars. Right now it has two, so it's short by two, and the game adds two just out of view. Count again. Wants four, has four, so nothing spawns. Every road in the bubble does this, over and over. | Explainer: one road with a target of four cars. It has two, two are added, and on the recount it is full. | Patent |
| L4-02 | 7:08 | 18 | The obvious way to count nearby is a straight line distance. The patent shows why that breaks. A car up on a highway overpass gets counted as if it were on the street underneath, even though the two roads never connect. | Stick-figure clerk counting cars inside a circle. A car on the overpass above gets counted as if it were on his street. | Patent |
| L4-03 | 7:26 | 15 | So I built the straight line version on purpose, to see if the bug is real. Every red mark is a spot where the game decided the road was full when it wasn't. | Red marks building up, sped up, with a count. | My sim |
| L4-04 | 7:41 | 15 | They hug the highway. About sixty percent land within 90 meters of it, twice what you'd expect from where cars normally spawn. And the streets alongside end up with about a fifth fewer cars. | Same shot, pushing in on the marks along the highway. | My sim |
| L4-05 | 7:56 | 12 | The patent's fix is to measure along the road and only count cars you could actually drive to. Same city, same seed. The red marks are gone. | Counting along the road. No red marks appear. | Patent, My sim |
| L4-06 | 8:08 | 6 | Now the city holds up. Time to commit a crime in it. | Street level, following the car through traffic. | My sim |

## Loop 5: how the police find you (from 8:14)

| Shot | At | Secs | Narration | On screen | Tag |
|---|---|---|---|---|---|
| L5-01 | 8:14 | 12 | One star, one patrol car. This is roughly what GTA 5 shows you on the minimap. Every officer has a cone of vision, and buildings block it. | A one-star chase. The patrol car and its vision cone, clipped by buildings. | Modders |
| E4 | 8:26 | 21 | The test behind that cone is three questions. Is the car close enough? Is it inside the angle the officer is facing? And is there a clear straight line between them, with nothing in the way? Fail any one and you're invisible. Pass all three and you're seen. | Explainer: an officer, a cone and a building. The car stops in four places: too far, outside the angle, behind the building, and seen. | My sim |
| L5-02 | 8:47 | 14 | Get out of every cone and they don't just give up. They drive to the last place they saw you and search outward from there. Stay hidden long enough and you're clear. | The car breaks line of sight. A question mark marks where police last saw it. The timer runs out. | My sim |
| L5-03 | 9:01 | 9 | It takes longer the more stars you have. In my version, ten seconds at one star, forty at five. | My wanted-level rules as a small table. | My sim |
| L5-04 | 9:10 | 15 | Here's a two star chase where the police only know what they can see. Watch the question mark. That's where they think I am. They're heading there, and I'm not. | Police converge on the question mark while the car sits parked nearby. | My sim |
| L5-05 | 9:25 | 15 | Now the same chase with the kind of police Rockstar described. Psychic police. No question mark, no search. Every unit knows exactly where I parked. | Same start, same car. Police drive straight to it. | Rockstar, My sim |
| L5-06 | 9:40 | 10 | In my version a helicopter joins at four stars. It sees over buildings, but not under highway. | Five stars: units, a roadblock, and the helicopter circling. | My sim |
| L5-07 | 9:50 | 17 | I came up with five ways to run. Head for the highway. Floor it in a straight line. Break line of sight and keep moving. Turn at every junction. Or break line of sight and hide. Pick one now. | Five small scenes, one per plan, appearing as each is named. Then PICK ONE. | My sim |

## Loop 6: the experiment (from 10:07)

| Shot | At | Secs | Narration | On screen | Tag |
|---|---|---|---|---|---|
| L6-01 | 10:07 | 17 | Then I ran all five, against three police tactics, at every star level. Once against psychic police and once against police who have to search. Six thousand chases, same starting point. | A five-star chase at double speed, ending in a capture. | My sim |
| L6-02 | 10:24 | 9 | Psychic police first. One star is easy. By five stars you get away about two percent of the time. | Chart: escape rate by stars. The psychic line draws in. | My sim |
| L6-03 | 10:33 | 10 | Make them search and the five star goes from two percent to about sixteen. Still brutal, but now it's possible. | Same chart. The searching line draws in above it. | My sim |
| L6-04 | 10:43 | 12 | The bigger change is hiding. At two stars, hiding from psychic police works eight percent of the time. Against police who have to search, about sixty. | Chart: hiding only. Psychic line first, then the searching line. | My sim |
| L6-05 | 10:55 | 14 | That's a whole way of playing that only exists because of one design decision. If the police always know where you are, there's almost no such thing as hiding. | The parked car waits while police search the wrong spot. The timer runs out: escaped. | My sim |
| L6-06 | 11:09 | 18 | Here's the twist though. Even with police who search, hiding is the worst plan from two stars up. At four and five stars it never worked once. The best plan at every level was the highway. Forty one percent at five stars. | Chart: all five plans against searching police. Hiding draws first, then the others stack above it, highway last. | My sim |
| L6-07 | 11:27 | 15 | My best explanation is how they search. They sweep outward from the last place they saw you, so a car parked near that spot gets found before the timer runs out. Distance beats cover. | Three stars. The car parks, the search ring spreads out from the question mark, and a unit finds it. | My sim |
| L6-08 | 11:42 | 14 | My car is slightly faster than the police, so I checked that wasn't the whole story. I reran it with police slower than me and faster than me. The ranking didn't flip. | Chart: escape rate against police speed. Highway lines stay above hiding lines all the way across. | My sim |

## Loop 7: the GTA 6 version (from 11:56)

| Shot | At | Secs | Narration | On screen | Tag |
|---|---|---|---|---|---|
| G-01 | 11:56 | 21 | Everything so far is GTA 5's shape, with the cheating taken out. GTA 6 goes further, and Rockstar has said how. A crime has to be witnessed before the police hear about it. They work from a description, including which car you're in. And they search a marked area. | Three changes Rockstar has described for GTA 6, each with who said it and to whom. | Rockstar |
| G-02 | 12:17 | 21 | So I added two of those to my sim. One, a search area around the last place you were seen. Wait out the timer inside it, and they keep looking. Two, a car description. Switch cars out of sight, and an officer has to get close to recognize you. | The two rules added to the sim. | My sim |
| G-03 | 12:38 | 19 | Same chase as before, same hiding spot. Last time the timer ran out and I was free. This time I'm still inside the search area, so they keep looking. And they find me. | The hiding chase again, now with a dashed search area. The timer runs out, the car is still inside the area, and a unit finds it. | My sim |
| G-04 | 12:57 | 22 | So here's a sixth plan. Break line of sight, park, and switch cars. It takes a few seconds, and I have to stay unseen the whole time. Once it's done, that ampersand is me, and unless an officer gets close, I'm just traffic. | The car parks out of sight, a switching-cars timer counts up, the @ becomes an &, and it drives away. | My sim |
| G-05 | 13:19 | 11 | The numbers. With a search area, hiding at two stars drops from about sixty percent to twenty four. At three stars it is five. | Chart: hiding with the timer only, then with the search area added. | My sim |
| G-06 | 13:30 | 22 | Switching cars brings the quiet option back. Eighty percent at two stars, against twenty four for just hiding. The fast plans barely change. They leave the search area anyway. And running still wins. From four stars up, switching almost never works. There's rarely a quiet moment long enough to make the switch. | Chart: six plans against the search area and car description. Hiding first, then switching cars well above it, then the fast plans on top. | My sim |

## Close (from 13:52)

| Shot | At | Secs | Narration | On screen | Tag |
|---|---|---|---|---|---|
| C-01 | 13:52 | 20 | So that's what I've found. Game traffic can get by on cars with nowhere to be, living in a bubble that follows you around. Police that have to search are what make hiding possible. And a search area takes it away again, unless you change cars. | The bubble drifting through the empty city. | My sim |
| C-03 | 14:12 | 26 | The whole thing runs in your browser and the code is open. I also wrote all of this up as a paper, with the methods, the statistics and everything I cut from this video. That and every source are linked in the description. See if you can beat forty one percent. | A five-star highway run that gets away. End screen goes over this. | My sim |

Total: 60 shots, 14:38 of footage, 1890 words of narration.
