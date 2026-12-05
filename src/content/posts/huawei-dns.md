---
title: "bye~cloudflare hi~huaweidns"
keywords: ["华为云DNS", "Cloudflare", "EdgeOne", "DNS分流"]
published: 2026-07-14 14:00:48
updated: 2026-12-05
description: "本文主要介绍了作者为了防止自己的服务器被打死而想到的分流方案，为完成海外和国内分流而将dns服务器改为了华为云"
tags: []
category: "技术"
---

这次其实是标题党了（：，我肯定是离不开cf的，但是我的域名它可以啊哈哈。

因为现在博客换成服务器部署了，所以我特地盯了两天流量，发现绝大多数情况还是比较稳定的，基本没有太大的波动，但是为了防止被打死，我决定研究一下如何分流，让海外走edgeone，国内直连服务器

首先是dns解析商的选择，因为我有很多域名所以为了这个分流果断抛弃了cloudflare（事实上只是把别的服务器绑到别的在cf的域名而已了，之前有用过阿里的dns，但听说最近有限制请求次数，就换了华为云

其实还是很麻烦的，本站的很多资源比如图片都在原来的upxuu.com子域名上，且由于是cf反代GitHub raw的方案根本动不了😅，我也是十分的聪明直接给所有文章的图片批量替换为了新域名

迁移好dns以后，就可以配分流的了，起初我是用的cloudflare workers 但是 这自定义主机名死活就是搞不好，一直522，索性直接换edgeone pages，反正海外也慢不到哪里去

![image-20260714141124572](https://img.upxuu.lcrworld.xyz/images/2026/7/14/1784009485927_132.webp)

可以看到也是配置好了（666我这咋画的）

![image-20260714141235504](https://img.upxuu.lcrworld.xyz/images/2026/7/14/1784009556142_438.webp)

有的节点dns还没有更新

当然，为了防止有神人指定dns去直接绕过限制打我，又让caddy设了白名单，海外ip一律444

![image-20260714141606796](https://img.upxuu.lcrworld.xyz/images/2026/7/14/1784009767619_142.webp)

![image-20260714141727789](https://img.upxuu.lcrworld.xyz/images/2026/7/14/1784009848458_319.webp)

十分安全👍
