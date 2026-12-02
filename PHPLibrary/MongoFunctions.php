<?php
/*
	This is a library file with functions relating to saving and loading data to/from the MongoDB database.
*/

require_once ("vendor/autoload.php");
require_once ("PHPLibrary/PHPFunctions.php");
require_once ("PHPLibrary/Logging.php");


//Bare metal (ish) MongoDB functions
//-------- -------- -------- -------- -------- -------- -------- -------- 

//Handles creating a connection to MongoDB.
function connect_MongoDB () {
	$mongoCredentials = loadDBCredentials();
	if (!$mongoCredentials) {
		echo "Error: unable to retrieve credentials from config file.<br />\r\n";
		writeLog("Error: unable to retrieve credentials from config file.");
		exit(1);
	}
	
	try {
		$mongo = new MongoDB\Client($mongoCredentials);
		$db = $mongo->Primes;
		
		writeLog("Successfully connected to DB.");
		
		return $db;
	} catch (Exception $e) {
		echo "Error connecting to database:<br />\r\n" . $e;
		writeLog ("Error connecting to database:<br />\r\n" . $e);
		exit(1);
	}
}


//Functions for interacting with the config file that stores DB credentials.
//-------- -------- -------- -------- -------- -------- -------- -------- 

//Loads credentials etc for accessing the database.
//Returns the credentials as a string on success, or false on failure.
function loadDBCredentials() {
	//We may want to make this configurable later.
	//This isn't storing anything sensitive, so security isn't a big deal.
	$filename = "credentials.dat";
	
	if (!file_exists ($filename)) {
		//It doesn't exist, so we can't actually do anything.
		
		//Spit out a generic default so it's easy for the user to set it up, then quit.
		$response = createDefaultCredentialsFile();
		
		return false;
	}
	
	$itemsFound = [];
	
	//We'll read the file one line at a time.
	//For now, we just want the MongoDB connection string.
	//We'll leave room to maybe send back more information later.
	$fp = fopen ($filename, "r");
	while ($oneLine = trim(fgets($fp))) {
		if ($oneLine === "") {
			//We can skip blank lines.
			continue;
		}
		
		//Allow for commented out lines: anything starting with # or //
		if (substr($oneLine, 0, 1) == "#" || substr($oneLine, 0, 2) == "//") {
			continue;
		}
		
		//Check if this line is in the format "something : something"
		$index = strpos($oneLine, ":");
		if ($index === false) {
			//It's not in there.
			//We don't know what's going on with this line, so we'll complain and quit.
			writeLog("Error: unable to parse line from config file:");
			writeLog($oneLine);
			return false;
		} else {
			//This appears to be a valid line of text.
			$first = trim(substr($oneLine, 0, $index));
			$second = trim(substr($oneLine, $index+1));
			
			//For now we'll whitelist certain indices.
			if (strtolower($first) == "mongodb") {
				$itemsFound["MongoDB"] = $second;
			}
		}
	}
	fclose ($fp);
	
	if (count($itemsFound) == 0) {
		//We didn't find anything.
		return false;
	} else if (isset ($itemsFound["MongoDB"])) {
		//For now, we just return this one string.
		//This may change later.
		return $itemsFound["MongoDB"];
	} else {
		//There's someething here, but not what we want.
		writeLog("Error: credentials.dat in unknown format.");
		writeLog("Found data: ".json_encode ($itemsFound));
		return false;
	}
}


//Creates a default credentials file with each of the indices present for editing.
//Returns true on success (or if file already exists), or false on failure.
function createDefaultCredentialsFile() {
	//We may make this configurable later.
	$filename = "credentials.dat";
	
	//If the file exists and isn't empty, we're done.
	//We can't risk overwriting actual data with empty presets.
	if (file_exists($filename) && filesize($filename) > 0) {
		//There's a file here with stuff in it.
		//I don't feel like writing something to check the contents and make sure it looks like credentials, so we'll assume it's fine.
		return true;
	}
	
	//Create (as appropriate) and populate the file.
	$fp = fopen ($filename, "w");
	
	$defaultContents = 
		"MongoDB: \r\n";
	
	$response = fwrite ($fp, $defaultContents);
	if ($response === false) {
		//Writing failed.
		return false;
	}
	
	fclose($fp);
	
	return true;
}


//MongoDB-related functions customized for dealing with primes.
//-------- -------- -------- -------- -------- -------- -------- -------- 

//Combines the Owned and Primes halves of an item into one entry.
//Whitelists certain indices, so we don't need to worry about extra info sneaking in.
	//On the other hand, this will need to be updated if we ever add more indices.
function combineItemHalves ($owned, $primes) {
	$combined = [];
	
	//Combine the relevant indices.
	//Check the names against each other, in case we've accidentally been given mismatched pieces.
	if (isset ($owned["Name"]) && isset ($primes["Name"])) {
		if ($owned["Name"] == $primes["Name"]) {
			$combined["Name"] = $owned["Name"];
		}
	}
	//In case we only get one of these sent in:
	else if (isset($owned["Name"]) && $primes === []) {
		$combined["Name"] = $owned["Name"];
	} else if (isset($primes["Name"]) && $owned === []) {
		$combined["Name"] = $primes["Name"];
	}
	
	//We ignore the _id fields because the user doesn't need to see those.
	
	//Most of the others each exist in only one side or the other.
	$combined["IsOwned"] = (isset ($owned["IsOwned"])) ? $owned["IsOwned"] : false;
	$combined["Blueprint"] = (isset ($owned["Blueprint"])) ? $owned["Blueprint"] : 0;
	
	$combined["IsVaulted"] = (isset ($primes["IsVaulted"])) ? $primes["IsVaulted"] : false;
	$combined["IsResurgence"] = (isset ($primes["IsResurgence"])) ? $primes["IsResurgence"] : false;
	
	//Components must be combined.
	$ownedComponents = (isset ($owned["Components"])) ? $owned["Components"] : [];
	$primeComponents = (isset ($primes["Components"])) ? $primes["Components"] : [];
	$temp = combineComponentsLists($primeComponents, $ownedComponents);
	$combined["Components"] = $temp;
	
	return $combined;
}


//Combines the Components arrays from the Primes and PrimesOwned tables into one array.
//Each object will be combined into the form:
//	{
//		Name: string,		The component's name.
//		Owned: int,			How many of this component the user has.
//		Needed: int			How many of this component this prime requires.
//	}
//
function combineComponentsLists ($primeList, $ownedList) {
	$ret = [];
	
	//First, break them out by component name
	$stuffByName = [];
	
	//We'll start with $primeList, so that we can assume 0 owned if there's no matching entry in $ownedList.
	for ($a = 0; $a < count($primeList); $a++) {
		$thisthing = $primeList[$a];
		
		$name = false;
		if (isset ($thisthing["Name"])) {
			$name = $thisthing["Name"];
		} else {
			writeLog("Warning: unable to combine components because Name is missing.");
			writeLog("Prime: ".json_encode($primeList[$a]));
			continue;
		}
		
		$needed = 0;
		if (isset ($thisthing["Qty"])) {
			$needed = $thisthing["Qty"];
		} else {
			writeLog("Warning: unable to combine components because Qty is missing.");
			writeLog("Primes: ".json_encode($primeList[$a]));
			continue;
		}
		
		//Now store this info.
		if (isset ($stuffByName[$name])) {
			//We somehow have multiples of the same component.
			echo "Error: duplicate of component $name<br />";
			writeLog("Error: duplicate of component $name");
			continue;
		}
		
		$stuffByName[$name] = [
			"Name" => $name,
			"Needed" => $needed
		];
	}
	
	//Now we go throug $ownedList.
	for ($a = 0; $a < count($ownedList); $a++) {
		$thisthing = $ownedList[$a];
		
		$name = false;
		if (isset ($thisthing["Name"])) {
			$name = $thisthing["Name"];
		} else {
			writeLog("Warning: unable to combine components because Name is missing.");
			writeLog("Owned: ".json_encode($ownedList[$a]));
			continue;
		}
		
		$owned = 0;
		if (isset ($thisthing["Qty"])) {
			$owned = $thisthing["Qty"];
		} else if (isset($thisthing["Owned"])) {
			$owned = $thisthing["Owned"];
		} else {
			writeLog("Warning: unable to combine components because Qty is missing.");
			writeLog("Owned: ".json_encode($ownedList[$a]));
			continue;
		}
		
		//Now update this component's listing.
		$stuffByName[$name]["Owned"] = $owned;
	}
	
	//Now we convert this back to a numeric array and send it back.
	$ret = array_values ($stuffByName);
	return $ret;
}


//Deletes one prime, specified by name.
//Returns the total number of documents deleted.
function deletePrime ($primeName) {
	
	//We'll make sure this is properly sanitized, just in case it wasn't yet.
	whitelistCharacters($primeName);
	
	$db = connect_MongoDB();
	
	$primesCollection = $db->Primes;
	$primesOwnedCollection = $db->PrimesOwned;
	
	//There should only be 1 in each table, but we can't guarantee that.
	//We'll delete everything with that name so we can be sure the thing is entirely gone.
	$primeResponse = $primesCollection->deleteMany(["Name" => $primeName]);
	$ownedResponse = $primesOwnedCollection->deleteMany(["Name" => $primeName]);
	
	$deletedPrime = $primeResponse->getDeletedCount();
	$deletedOwned = $ownedResponse->getDeletedCount();
	
	writeLog("Deleting item: ".$primeName.": deleted ".$deletedPrime." item(s) from Primes and ".$deletedOwned." item(s) from Owned.");
	
	return $deletedPrime + $deletedOwned;
}


//Retrieves the information on primes, and stitches the entries from the Primes and PrimesOwned collections for each one into a single object.
function fetchPrimes ($filter) {
	$db = connect_MongoDB();
	
	$primesCollection = $db->Primes;
	$primesOwnedCollection = $db->PrimesOwned;
	
	//We're just going to query the two collections separately and then combine them.
	
	$ownedResults = $primesOwnedCollection->find(['Name' => ['$regex' => $filter]], ['sort' => ['Name' => 1]]);
	
	$listOfNames = [];
	$data = [];
	
	foreach ($ownedResults as $prime) {
		$name = $prime["Name"];
		$temp = [];
		foreach ($prime as $index => $value) {
			if ($index == "_id") {
				continue;
			} else if ($index == "HaveBlueprint") {
				//Special case: converting from boolean 'have blueprint' to integer 'number of blueprints'
				if ($value === true) {
					$value = 1;
				} else if ($value === false) {
					$value = 0;
				}
				$index = "Blueprint";
			}
			$temp[$index] = $value;
		}
		
		$data[$name] = $temp;
		array_push($listOfNames, $name);
	}
	writeLog("Temp: ".count($data));
	
	$ret = [];
	
	//Get the general information on the primes and fold it into the same array.
	$primeResults = $primesCollection->find(['Name' => ['$in' => $listOfNames]], ['sort' => ['Name' => 1]]);
	foreach ($primeResults as $prime) {
		$name = $prime["Name"];
		
		//Retrieve what we already found for this item.
		//There should always be something there, but it costs very little to check.
		$owned = isset($data[$name]) ? $data[$name] : [];
		
		$combined = combineItemHalves($owned, $prime);
		
		//Check for duplicates so we can complain about them.
		if (isset($ret[$name])) {
			writeLog("Error: found duplicate entry for ".$name);
			//We won't do anything here because we don't know which one is correct.
		}
		
		$ret[$name] = $combined;
		
		//Clear out the entry in $data so we can tell if there's anything left over at the end.
		unset($data[$name]);
	}
	
	//If there's anything left in $data, we want to include it too.
	foreach ($data as $item) {
		//We'll use combineItemHalves() because it helps get things in the right format.
		$combined = combineItemHalves($item, []);
		$name = isset($combined["Name"]) ? $combined["Name"] : false;
		if ($name) {
			$ret[$name] = $combined;
		} else {
			writeLog("Warning: found item with no name: ".json_encode($combined));
			writeLog(json_encode($item));
		}
	}
	
	writeLog ("Fetched data on " . count($ret) . " items from the DB.");
	
	writeLog("Fetched data: " . json_encode($ret));
	
	return $ret;
}


//Retrieves one item by name.
//Returns empty array if no such item was found.
//Returns false in the event of an error.
function fetchItemByName ($name) {
	writeLog("fetchItemByName(".$name.")");
	$db = connect_MongoDB();
	
	$primesCollection = $db->Primes;
	$primesOwnedCollection = $db->PrimesOwned;
	
	$ownedResults = $primesOwnedCollection->find(['Name' => $name]);
	$primeResults = $primesCollection->find(['Name' => $name]);
	
	//We've been given cursors pointing to MongoDB results, now we want to process them.
	//We should either have 0 or 1 item in each set of responses, so it shouldn't be a big deal to just make them arrays.
	$ownedItems = [];
	$primeItems = [];
	foreach ($ownedResults as $item) {
		array_push($ownedItems, $item);
	}
	foreach ($primeResults as $item) {
		array_push($primeItems, $item);
	}
	
	if (count($ownedItems) > 1 || count($primeItems) > 1) {
		//Something has gone wrong, there are multiple entries for this item floating around.
		//We don't know what's best to do, so we'll just complain and quit.
		writeLog("Error: found multiple entries for item ".$name);
		writeLog("Primes: " . json_encode ($primeItems));
		writeLog("Owned: " . json_encode ($ownedItems));
		return false;
	} else if (count($ownedItems) == 1 && count($primeItems) == 1) {
		//They're both present, we're good to go.
		//Combine the entries and send them back.
		return combineItemHalves($ownedItems[0], $primeItems[0]);
	} else if (count($ownedItems) == 1) {
		//For some reason, we only have info about how many are owned, not the basic info about this item.
		//This shouldn't be possible, but we'll assume 0 for everything from Primes.
		return combineItemHalves($ownedItems[0], []);
	} else if (count($primeItems) == 1) {
		//We have the basic info about this item, but not about how many are owned.
		//Assume 0 for every entry in Owned.
		return combineItemHalves([], $primeItems);
	} else {
		//We don't have either.
		return [];
	}
}


//Saves an item to the DB, deleting any existing entry/ies before doing so.
//Returns true on success, or false on failure.
function saveOrUpdatePrime($info) {
	writeLog("saveOrUpdatePrime(\$info)");
	
	if (!isset($info["Name"])) {
		//We need a name to save this under.
		
		writeLog("Errorr: unable to save item because there is no name.");
		writeLog(json_encode ($info));
		
		return false;
	}
	
	//Make sure booleans are boolean rather than "true" or "false" or whatever.
	$info["IsOwned"]		= isset($info["IsOwned"])		? equateToBoolean($info["IsOwned"])			: false;
	$info["IsVaulted"]		= isset($info["IsVaulted"])		? equateToBoolean($info["IsVaulted"])		: false;
	$info["IsResurgence"]	= isset($info["IsResurgence"])	? equateToBoolean($info["IsResurgence"])	: false;
	
	//We need to figure out what, if anything, to overwrite.
	$primeIDToOverwrite = false;
	$ownedIDToOverwrite = false;
	$oldPrime = false;
	$oldOwned = false;
	$newPrime = false;
	$newOwned = false;
	
	if (isset ($info["OldName"]) && isset ($info["Name"]) && $info["OldName"] == $info["Name"]) {
		//The name and old name are identical, we'll simplify this process by getting rid of old name.
		unset($info["OldName"]);
	}
	
	//Check which IDs, if any, already exist.
	if (isset ($info["OldName"])) {
		$temp = getIDsForPrime($info["OldName"]);
		
		if ($temp) {
			if ($temp["prime"]) {
				$oldPrime = $temp["prime"];
			}
			if ($temp["owned"]) {
				$oldOwned = $temp["owned"];
			}
		}
	}
	if (isset ($info["Name"])) {
		$temp = getIDsForPrime($info["Name"]);
		
		if ($temp) {
			if ($temp["prime"]) {
				$newPrime = $temp["prime"];
			}
			if ($temp["owned"]) {
				$newOwned = $temp["owned"];
			}
		}
	}
	
	if ($oldPrime && $newPrime) {
		//There are entries under both of these names, we don't know which is valid.
		
		writeLog("Error: unable to save prime because there are Primes entries under both names ".$info["OldName"]." and ".$info["Name"]);
		return false;
	}
	if ($oldOwned && $newOwned) {
		//There are entries under both of these names, we don't know which is valid.
		
		writeLog("Error: unable to save prime because there are Owned entries under both names ".$info["OldName"]." and ".$info["Name"]);
		return false;
	}
	
	//Now we'll build the documents to update or insert.
	$primeDocument = [];
	$primeDocument["Name"] = $info["Name"];
	$primeDocument["IsVaulted"] = (isset($info["IsVaulted"])) ? $info["IsVaulted"] : false;
	$primeDocument["IsResurgence"] = (isset($info["IsResurgence"])) ? $info["IsResurgence"] : false;
	$primeDocument["Components"] = [];
	
	$ownedDocument = [];
	$ownedDocument["Name"] = $info["Name"];
	$ownedDocument["IsOwned"] = (isset($info["IsOwned"])) ? $info["IsOwned"] : false;
	$ownedDocument["Blueprint"] = (isset($info["Blueprint"])) ? (int)$info["Blueprint"] : 0;
	$ownedDocument["Components"] = [];
	
	//We'll deal with both sets of components at the same time.
	if (isset ($info["Components"])) {
		//We're looking to give each one a Name and a Qty.
		for ($a = 0; $a < count($info["Components"]); $a++) {
			$name = false;
			if (isset($info["Components"][$a]["Name"])) {
				$name = $info["Components"][$a]["Name"];
			} else {
				writeLog("Error: unable to save component because it is missing a name.");
				writeLog(json_encode ($info));
				//We have no name to use, so we'll just skip this one for now.
				continue;
			}
			$needed = (isset ($info["Components"][$a]["Needed"])) ? (int)$info["Components"][$a]["Needed"] : 0;
			$owned = (isset ($info["Components"][$a]["Owned"])) ? (int)$info["Components"][$a]["Owned"] : 0;
			
			array_push ($primeDocument["Components"], ["Name" => $name, "Qty" => $needed]);
			array_push ($ownedDocument["Components"], ["Name" => $name, "Qty" => $owned]);
		}
	}
	
	$primeDocument = sanitizePrime($primeDocument);
	$ownedDocument = sanitizePrime($ownedDocument);
	
	//We'll blindly delete everything with the same name as this, to make sure we don't get into situations where there are multiple entries for the same item.
	deletePrime ($info["Name"]);
	if (isset ($info["OldName"])) {
		deletePrime ($info["OldName"]);
	}
	
	//Save the data to the DB.
	$response = insertOneWrapper("primes", $primeDocument);
	if ($response) {
		writeLog ("Inserted Prime: " . json_encode ($primeDocument));
	} else {
		writeLog("Error: unable to insert item " . json_encode ($primeDocument));
		return false;
	}
	
	//$response = $primesOwnedCollection->insertOne ($ownedDocument);
	$response = insertOneWrapper("owned", $ownedDocument);
	if ($response) {
		writeLog ("Inserted Owned: " . json_encode ($ownedDocument));
	} else {
		writeLog("Error: unable to insert owned item " . json_encode ($ownedDocument));
		return false;
	}
	
	//If we get this far, assume everything went fine.
	return true;
}


//Looks up the given name and returns the _id attributes associated.
	//Returns them in the format
		//[
		//	"prime" => "id goes here",
		//	"owned" => "id goes here"
		//]
//In the event that either of them doesn't have an entry, the value false will be substituted in place of it's _id.
//In the event that either of them has multiple entries, the function will return false instead.
function getIDsForPrime ($name) {
	writeLog("Fetching IDs for the item named \"".$name."\"");
	$db = connect_MongoDB();
	$primesCollection = $db->Primes;
	$primesOwnedCollection = $db->PrimesOwned;
	
	$primeID = false;
	$ownedID = false;
	
	$primesResults = $primesCollection->find(['Name' => $name]);
	foreach ($primesResults as $prime) {
		if ($primeID) {
			writeLog("Error: cannot fetch ID for the item ".$name." because it has multiple entries in Primes.");
			return false;
		}
		$primeID = $prime["_id"];
	}
	
	$ownedResults = $primesOwnedCollection->find(['Name' => $name]);
	foreach ($ownedResults as $prime) {
		if ($ownedID) {
			writeLog("Error: cannot fetch ID for the item ".$name." because it has multiple entries in Owned.");
			return false;
		}
		$ownedID = $prime["_id"];
	}
	
	writeLog("Found IDs for item: primes is ".$primeID." and owned is ".$ownedID);
	
	return [
		"prime" => $primeID,
		"owned" => $ownedID
	];
}


//Runs MongoDB's insertOne() function, with a bit of logic around the edges.
//Returns true on success, or false on failure.
function insertOneWrapper ($table, $toInsert) {
	$db = connect_MongoDB();
	$collection = false;
	
	//Figure out which table to save to.
	if (strtolower($table) == "primes") {
		$collection = $db->Primes;
	} else if (strtolower($table) == "owned" || strtolower($table) == "primesowned") {
		$collection = $db->PrimesOwned;
	} else {
		writeLog("Error: insertOneWrapper told to use table ".$table);
		return false;
	}
	
	//We'll try again a couple times in case there was a one-off issue.
	for ($tries = 3; $tries > 0; $tries--) {
		$response = $collection->insertOne($toInsert);
		
		$count = $response->getInsertedCount();
		
		if ($count == 1) {
			//Great, we're done.
			return true;
		} else if ($count > 1) {
			//This shouldn't be possible.
			writeLog("Warning: insertOneWrapper() somehow inserted ".$count." entries.");
			return true;
		} else {
			//This failed to insert anything.
			writeLog("Insert one failed with errors: ".json_encode ($response->getWriteErrors()));
		}
		
		if ($tries > 0) {
			sleep(1);
		}
	}
	
	//If we get this far, it's failed and we're out of retries.
	writeLog("Insert one giving up.");
	return false;
}


?>