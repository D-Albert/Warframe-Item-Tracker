<?php
/*
	A web application for storing information on primes and prime components in Warframe.
*/

require_once ("PHPLibrary/Logging.php");
require_once ("PHPLibrary/MongoFunctions.php");


//We'll just clear the log each time this runs.
//People will need to check the logs promptly if something happens.
clearLog();
$resp = writeLog("Program runs.");


//Retrieves saved info on primes from the DB.
//Translates it into the format the JS layer will expect.
//Returns a string that can be echoed into the JS.
function retrieveInfo() {
	$data = fetchPrimes("");
	$data = array_values($data);
	
	return json_encode ($data);
}

$info = retrieveInfo();


?>
<!DOCTYPE HTML>
<html>
<head>
	<title>Warframe Primes</title>
	
	<link rel="stylesheet" href="Primes.css" />
	<style></style>
	
	<script type="text/javascript" src="Library/jquery-3.7.1.min.js"></script>
	<script type="text/javascript" src="Library/Primes.js"></script>
	<script type="text/javascript">
		var info = <?php echo $info; ?>;
	</script>
</head>
<body>
	<!-- Controls area -->
	Controls:<br />
	<div id="controlsWrapper">
		<div id="filterBoxWrapper">
			Filter: 
			<input type="text" id="filterBox" onkeyup="filterBoxDelay()" />
			<input type="button" value="X" onclick="clearFilterBox()" />
		</div>
		
		<div id="filterOptions">
			<div id="ownedToggleWrapper">
				Owned:<br />
				<span class='radioWrapper' onclick='radioClick("ownedToggleAll")'><input type='radio' name='ownedToggle' id='ownedToggleAll' value=0 checked='checked' /> Both</span><br />
				<span class='radioWrapper' onclick='radioClick("ownedToggleYes")'><input type='radio' name='ownedToggle' id='ownedToggleYes' value=1 /> Owned</span><br />
				<span class='radioWrapper' onclick='radioClick("ownedToggleNo")' ><input type='radio' name='ownedToggle' id='ownedToggleNo' value=-1 /> Unowned</span><br />
			</div>
			<div id="haveBPToggleWrapper">
				Have BP:<br />
				<span class='radioWrapper' onclick='radioClick("haveBPToggleAll")'><input type='radio' name='haveBPToggle' id='haveBPToggleAll' value=0 checked='checked' /> Both</span><br />
				<span class='radioWrapper' onclick='radioClick("haveBPToggleYes")'><input type='radio' name='haveBPToggle' id='haveBPToggleYes' value=1 /> Owned</span><br />
				<span class='radioWrapper' onclick='radioClick("haveBPToggleNo")' ><input type='radio' name='haveBPToggle' id='haveBPToggleNo' value=-1 /> Unowned</span><br />
			</div>
			<div id="vaultedToggleWrapper">
				Vaulted:<br />
				<span class='radioWrapper' onclick='radioClick("vaultedToggleAll")'><input type='radio' name='vaultedToggle' id='vaultedToggleAll' value=0 checked='checked' /> Both</span><br />
				<span class='radioWrapper' onclick='radioClick("vaultedToggleYes")'><input type='radio' name='vaultedToggle' id='vaultedToggleYes' value=1 /> Yes</span><br />
				<span class='radioWrapper' onclick='radioClick("vaultedToggleNo")' ><input type='radio' name='vaultedToggle' id='vaultedToggleNo' value=-1 /> No</span><br />
			</div>
			<div id="resurgenceToggleWrapper">
				Resurgence:<br />
				<span class='radioWrapper' onclick='radioClick("resurgenceToggleAll")'><input type='radio' name='resurgenceToggle' id='resurgenceToggleAll' value=0 checked='checked' /> Both</span><br />
				<span class='radioWrapper' onclick='radioClick("resurgenceToggleYes")'><input type='radio' name='resurgenceToggle' id='resurgenceToggleYes' value=1 /> Yes</span><br />
				<span class='radioWrapper' onclick='radioClick("resurgenceToggleNo")' ><input type='radio' name='resurgenceToggle' id='resurgenceToggleNo' value=-1 /> No</span><br />
			</div>
			<div id="incompleteToggleWrapper">
				Incomplete Info:<br />
				<span class='radioWrapper' onclick='radioClick("incompleteToggleAll")'><input type='radio' name='incompleteToggle' id='incompleteToggleAll' value=0 checked='checked' /> Both</span><br />
				<span class='radioWrapper' onclick='radioClick("incompleteToggleYes")'><input type='radio' name='incompleteToggle' id='incompleteToggleYes' value=1 /> Incomplete</span><br />
				<span class='radioWrapper' onclick='radioClick("incompleteToggleNo")' ><input type='radio' name='incompleteToggle' id='incompleteToggleNo' value=-1 /> Complete</span><br />
			</div>
		</div>
		
		Smart Sort: <input type='checkbox' id='smartSortCheckbox' onclick='sortPrimes(false);' checked=checked />
		<input type="button" value="Reset Filters" onclick="resetFilters();" />
	</div>
	
	<!-- Quasi-form for adding new primes -->
	<div id="addNewWrapper">
		<input type="button" value="Add New Prime" id="addNewPrimeButton" onclick="toggleAddNewSection()" />
		<div id="addNewSection" style="display:none;">
			Name: <input type="text" id="addNewName" /><br />
			<!--Owned: <input type="checkbox" id="addNewOwned" /><br />-->
			<!--Have BP: <input type="checkbox" id="addNewBP" /><br />-->
			Components:
			<div id="addNewComponentsWrapper">
			</div>
			Is Vaulted: <input type="checkbox" id="addNewVaulted" /><br />
			Is in Resurgence: <input type="checkbox" id="addNewResurgence" /><br />
			<input type="button" value="Save" onclick="saveNewPrime()" />
		</div>
	</div>
	
	<!-- Feedback area -->
	<div id="feedbackArea"></div>
	
	<!-- List of primes -->
	<div>
		<table id="primesList">
			<thead>
				<th id='nameColumnHeader' class='columnHeader' onclick='sortPrimes("Name");'><span>Name</span></th>
				<th id='ownedColumnHeader' class='columnHeader' onclick='sortPrimes("Owned");'><span>Owned</span></th>
				<th id='haveBPColumnHeader' class='columnHeader' onclick='sortPrimes("HaveBP");'><span>Have BP</span></th>
				<th id='componentsColumnHeader' class='columnHeader' onclick='sortPrimes("Components");'><span>Components</span></th>
				<th id='vaultedColumnHeader' class='columnHeader' onclick='sortPrimes("Vaulted");'><span>Vaulted</span></th>
				<th id='resurgenceColumnHeader' class='columnHeader' onclick='sortPrimes("Resurgence");'><span>Resurgence</span></th>
				<th></th>
			</thead>
			<tbody></tbody>
			<tfoot></tfoot>
		</table>
	</div>
</body>
</html>
