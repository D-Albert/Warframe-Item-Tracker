<?php
/*
	An AJAX landing page to allow primes.php to interact with the server.
	
	If the action was successful, sends back "Success"
	Otherwise, sends back a Human-readable error message.
*/

require_once ("PHPLibrary/Logging.php");
require_once ("PHPLibrary/MongoFunctions.php");
require_once ("PHPLibrary/PHPFunctions.php");


$action = false;
if (isset ($_POST["Action"])) {
	$action = $_POST["Action"];
}
$info = false;
if (isset ($_POST["Info"])) {
	$info = $_POST["Info"];
}
//Sanitize this here so we don't need to worry about it later.
$info = sanitizePrime($info);

writeLog("ajax.php received arguments:");
writeLog("Action: ".json_encode($action));
writeLog("Info: ".json_encode ($info));

if (!$action) {
	//Do nothing
} else if ($action == "Save") {
	//Either save a new entry or update an existing one.
	
	if (!$info) {
		echo "Error: a prime is required.";
		return;
	}
	
	$resp = saveOrUpdatePrime ($info);
	if ($resp) {
		echo "Success";
	} else {
		echo "Error: unable to save item.";
	}
	return;
} else if ($action == "Delete") {
	if (!$info) {
		echo "Error: a prime is required.";
		return;
	}
	
	$resp = deletePrime ($info);
	if (resp) {
		echo "Success";
	} else {
		echo "Error: unable to delete item.";
	}
	return;
}


?>