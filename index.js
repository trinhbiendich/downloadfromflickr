const fs = require('node:fs');
const path = require('node:path');
const readline = require('node:readline');
const { createFlickr } = require('flickr-sdk');

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
});

function askQuestion(prompt) {
    return new Promise((resolve) => rl.question(prompt, resolve));
}

function formatYearMonth(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    return `${year}-${month}`;
}

var apiKey = process.env.FLICKR_API_KEY || "3be1f78e4ffd684826b296bb02f03597";
var apiSecret = process.env.FLICKR_API_SECRET || "2c59104f7a62cf18";
var userId = "nguyenthientri";
userId = "21593958@N02";
userId = "avarouge";
userId = "134120532@N07";
userId = "125277580@N05";
userId = "130871560@N05";
userId = "156061322@N07";
userId = "129783730@N08";
userId = "chuoihotrung";
userId = "kienk2s";
userId = "155341000@N03";
userId = "136491103@N08";
userId = "148094993@N08";
userId = "jasoncut";

userId = "160750797@N08";
userId = "smooth_couple";
userId = "131512338@N02"; // su ngao
userId = "128052694@N02"; // Tran Hoang Tuan
userId = "h2-studio";
userId = "tunglamphotography";
userId = "159183465@N07";
userId = "149678058@N02";
userId = "sonicxpx";
userId = "trungmuoi89";
userId = "pe3";
userId = "88641078@N02";
userId = "binhdoan";
userId = "155625187@N08";
userId = "beautycz";
userId = "159790050@N04";
userId = "137159220@N06"; // ppppeterbc
userId = "158109512@N06"; // Tuan Anh
userId = "zosomb";        // zoso_bad wolf
userId = "75691184@N07";
userId = "88641078@N02";
userId = "111636373@N07"; //Long Pham
userId = "110193463@N04"; //Kendy Nguyễn
userId = "132902449@N08"; //Quang Trần Ngọc
userId = "146660365@N05"; //Nguyễn Văn Thủy
userId = "134118540@N04"; // Nhut nhut
userId = "144411684@N07"; // Teo David
userId = "99002729@N07"; // Robin Huang
//userId = "120570187@N03"; // julie sachs
//userId = "150026643@N05"; // Kerry Parry
//userId = "147328511@N05";
//userId = "99135124@N00";
//userId = "63560570@N07";
//userId = "154791975@N06"; //  Nguyen Long
//userId = "139411529@N06"; // Hoang Khung
//userId = "159790050@N04"; // Huy Le
//userId = "168429883@N02"; // Hoang Thai
//userId = "164761985@N05"; // Chen Le
//userId = "lx3_sex_photographs";
//userId = "147593085@N05"; // Lucy Nguyen
//userId = "91933991@N02"; // Michelle
//userId = "116135263@N04"; // sawadee's art works

var pageStart = 1; // default 1
var firstStart = true;

var flickrOptions = {
    api_key: apiKey,
    secret: apiSecret
};

var rootPath = "datas/";
var dataPath = "datas/";
var pausePath = "pause";
var photoIds = "photoids/";
var perPage = 100;
var totalListPhotosPage = 1;

var imgs = [];
var pause = false;
var inProcess = true;

var concurentDownload = 0;

var abcObj = null;
var abcCurPage = null;

var authFile = "auth/" + formatYearMonth(new Date()) + ".json";

function createFlickrClient(options) {
    if (options.access_token && options.access_token_secret) {
        return createFlickr({
            consumerKey: options.api_key,
            consumerSecret: options.secret,
            oauthToken: options.access_token,
            oauthTokenSecret: options.access_token_secret,
        }).flickr;
    }
    return createFlickr(options.api_key).flickr;
}

async function authenticateWithOAuth(options) {
    const { oauth } = createFlickr({
        consumerKey: options.api_key,
        consumerSecret: options.secret,
        oauthToken: false,
        oauthTokenSecret: false,
    });

    const { requestToken, requestTokenSecret } = await oauth.request("oob");
    const authorizeUrl = oauth.authorizeUrl(requestToken, "read");
    console.log("Authorize this app by visiting:\n" + authorizeUrl);
    const verifier = (await askQuestion("Enter the Flickr OAuth verifier code: ")).trim();

    const { oauth: verifyOAuth } = createFlickr({
        consumerKey: options.api_key,
        consumerSecret: options.secret,
        oauthToken: requestToken,
        oauthTokenSecret: requestTokenSecret,
    });

    const { nsid, oauthToken, oauthTokenSecret } = await verifyOAuth.verify(verifier);
    return {
        api_key: options.api_key,
        secret: options.secret,
        user_id: nsid,
        access_token: oauthToken,
        access_token_secret: oauthTokenSecret,
    };
}

async function main() {
    fs.mkdirSync("auth", { recursive: true });
    fs.mkdirSync("bash", { recursive: true });
    fs.mkdirSync(photoIds, { recursive: true });

    if (fs.existsSync(authFile)) {
        console.log("Load config from file");
        flickrOptions = JSON.parse(fs.readFileSync(authFile, 'utf8'));
        xx();
    } else {
        try {
            flickrOptions = await authenticateWithOAuth(flickrOptions);
            fs.writeFileSync(authFile, JSON.stringify(flickrOptions, null, 2), 'utf-8');
            xx();
        } catch (err) {
            console.log("can't login", err.message || err);
            rl.close();
        }
    }
}

function xx() {
    const flickr = createFlickrClient(flickrOptions);
    abcObj = flickr;
    getListPhotos(flickr, pageStart);
    setInterval(function () {
        if (imgs.length > 0 && concurentDownload <= 50) {
            let nextItem = imgs.shift();
            concurentDownload++;
            console.log("Status concurent download: " + concurentDownload + " queue : " + imgs.length);
            downloadNoNeedName(nextItem.source, dataPath, function () {
                fs.writeFileSync(nextItem.photoIdFile, "");
            });
        } else if (imgs.length > 0) {
            console.log("Status concurent download: " + concurentDownload + " queue : " + imgs.length);
        }

        if (concurentDownload > 90) {
            pause = true;
            inProcess = false;
        } else {
            pause = false;
            if (!inProcess && !fs.existsSync(pausePath)) {
                inProcess = true;
                getListPhotos(abcObj, abcCurPage);
            }
        }
    }, 300);
}

async function download(url, filename, callback) {
    try {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`HTTP ${response.status} while downloading ${url}`);
        }
        const buffer = Buffer.from(await response.arrayBuffer());
        await fs.promises.writeFile(filename, buffer);
        callback();
    } catch (err) {
        console.log("Download error: " + (err.message || err));
        callback(err);
    }
}

function downloadNoNeedName(url, folder, callback) {
    let parsed = new URL(url);
    let fileName = folder + path.basename(parsed.pathname);
    fs.appendFileSync('bash/' + userId + '.sh', 'wget "' + url + '" -O ../' + fileName + '\n');
    fs.appendFileSync('bash/' + userId + '.txt', url + '\n');
    setTimeout(function () {
        callback();
        if (concurentDownload > 0) {
            concurentDownload = concurentDownload - 1;
        }
    }, 0);
}

function downloadNoNeedNameBK(url, folder, callback) {
    let parsed = new URL(url);
    let fileName = folder + path.basename(parsed.pathname);

    setTimeout(function () {
        download(url, fileName, function () {
            callback();
            if (concurentDownload > 0) {
                concurentDownload = concurentDownload - 1;
            }
        });
    }, 0);
}

function getListPhotos(flickrObj, curPage) {
    abcCurPage = curPage;
    dataPath = rootPath + userId + "/";
    if (!fs.existsSync(dataPath)) {
        fs.mkdirSync(dataPath, { recursive: true });
    }
    if ((curPage > totalListPhotosPage) && !firstStart) {
        // toi han
        console.log("Done !!!");
        rl.question(`The name to download? :`, (name) => {
            const trimmedName = name.trim();
            if (!trimmedName) {
                rl.close();
                return;
            }
            console.log(`Downloading for .. ${trimmedName}`);
            userId = trimmedName;
            firstStart = true;
            getListPhotos(flickrObj, 1);
        });
    } else if (!pause && !fs.existsSync(pausePath)) {
        firstStart = false;
        flickrObj("flickr.people.getPhotos", {
            per_page: perPage,
            page: curPage,
            user_id: userId,
        }).then(function (result) {
            var obj = result;
            totalListPhotosPage = Math.ceil((obj.photos.total * 1.0) / perPage);

            console.log("Current process ===========");
            console.log("Page : " + curPage + " / " + totalListPhotosPage + " pages");
            var photos = obj.photos.photo || [];

            processPhotos(flickrObj, photos, 0, curPage);
        }).catch(function (err) {
            console.log("Error : " + err);
            console.log("Retry get list photos.!!");
            setTimeout(function () {
                getListPhotos(flickrObj, curPage);
            }, 3000);
        });
    }
}

function processPhotos(flickrObj, photos, indx, pageOfPhotosList) {
    if (indx >= photos.length) {
        var nextPage = pageOfPhotosList + 1;
        getListPhotos(flickrObj, nextPage);
    } else {
        var curPhoto = photos[indx];
        if (!curPhoto) {
            processPhotos(flickrObj, photos, indx + 1, pageOfPhotosList);
            return;
        }
        console.log("Process for photo with id : " + curPhoto.id);
        var photoIdFile = photoIds + curPhoto.id;
        if (fs.existsSync(photoIdFile)) {
            console.log("File exists!");
            processPhotos(flickrObj, photos, indx + 1, pageOfPhotosList);
        } else {
            //console.log("Starting to download!");
            flickrObj("flickr.photos.getSizes", {
                photo_id: curPhoto.id,
            }).then(function (result) {
                var obj = result;
                if (obj.stat == "ok") {
                    var sizes = obj.sizes.size;
                    if (sizes.length > 0) {
                        var lastItem = sizes[sizes.length - 1];
                        imgs[imgs.length] = {
                            "source": lastItem.source,
                            "photoIdFile": photoIdFile
                        };
                    }
                }

                processPhotos(flickrObj, photos, indx + 1, pageOfPhotosList);
            }).catch(function (err) {
                console.log("Error. " + err);
                console.log("Retry index : " + indx + " now !!!");
                setTimeout(function () {
                    processPhotos(flickrObj, photos, indx, pageOfPhotosList);
                }, 3000);
            });
        }
    }
}

main();
